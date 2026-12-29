/* Layered skill effects (Project doc design/vfx_overhaul.md): window.FX_RECIPES, ability id -> what it plays. Read by recipe() in fx.js.
   A skill listed here plays its recipe instead of its element's or weapon's shared art. Visual only.

   Everything is timed round one moment, the hit (numbers, flinches and deaths wait for it). Times are ms at normal speed, places tile radii.
     lead      ms from the cast to the hit, for the wind-up and for sheets that build up before their peak (layers may start at -lead)
     shot      a projectile to the target; the hit is when it lands: { k key, s size, n how many, gap ms between them, ms + per x hexes = its flight,
               arc height, spin, to 'g' (lands on the ground), each 1 (one for every foe struck), at 'o' }
     line      an area line: { k, s, n, gap (radii between them), ms a hex, over (hexes flown past the end) }; each foe is hit as it passes
     L         layers: [key, where, start, size, { dx, dy, flip, rot, under, for, rng, skip }]
               where: who, then the height. t each one struck, u the caster, a the aimed hex, w every hex covered, o the other one (the unit or trap
               picked first, or where a charge began), l the Ascetic's linked ally, m half way along a charge. b the body's middle, g the ground, h over the head.
               dx is forward (mirrored when the target is to the left). under: beneath the units. for: loop that long. rng: only those frames.
     F         small flights: [key, from, to, start, flight ms, size, { n, gap, arc }]; from and to are u, t, a, o, l, or s (the sky over the target)
     sh        [strength, ms after the hit]: the screen shakes
     gap       ms between one struck unit and the next. near: strike those within so many hexes instead (ally: 1 for your side, foe: 1 for theirs)
     rush      1: a charge; its blink is not drawn. hide: 1: the other side sees nothing. star: 1: Falling Star's own targets
     add       1: played on top of the skill's own shared art, timed round its hit (the spells' second layers)
     dash      1: a k:'move' skill, played by FX.dash; o is where it left, a where it lands, and the hit is the landing
   shot.k 'missile' is whatever the weapon in hand fires. sprung_<id> is what a trap does when it is sprung (FX.spring).
   A key may end in a colour ('...#d7121e', darker '...#d7121e*.8'): see fx_sprites.js. Size 1 is the units' own pixel scale. */
(function () {
  const RED = '#d7121e', GOLD = '#fabe3c', VIO = '#873ce1', GRN = '#6ecd3c', STEEL = '#a5b9d2', TEAL = '#3cc8b4', ORG = '#ff8228', BLU = '#5096ff', PINK = '#f06eaa', WHT = '#ebebf5', JADE = '#46c878', YEL = '#ffe15a', ICE = '#9fe0ff', BRN = '#966e3c', INK = '#5a5078';
  const CRIT = 'impacts/crit-hit', BLOOD = 'impacts/blood-splat', RING = 'impacts/shockwave-ring', SUN = RING + ':solar', AURA = 'status/power-up-aura', DUST = 'smoke/dash-dust',
    LAND = 'smoke/landing-dust', WISP = 'projectiles/water-bolt-flight', SIGIL = 'shadow/hex-sigil', DOME = 'scifi/energy-shield', ARC = 'scifi/laser-sword-slash', SLASH = 'melee/quickdraw-slash', SPARK = 'impacts/hit-spark', U = { under: 1 };
  const charge = (col, L) => ({ rush: 1, lead: 200, sh: [5], L: [[DUST, 'og', -200, .8], ['fire/fire-dash' + col, 'mg', -200, .75, { dy: -.27 }]].concat(L) });

  const more = (L, o) => Object.assign({ add: 1, L }, o); // on top of the spell's own art
  const song = (c, L, o) => more([['derived/lute_hit', 'ub', 0, .5, { dx: .4 }], [RING + c, 'ug', 0, 1.2, U], [RING + c, 'ug', 160, 1.8, U]].concat(L), Object.assign({ gap: 40 }, o)); // two rings roll out, then each one it reaches answers
  const rune = (c, L) => more([['arcane/dispel' + c, 'ub', 0, .6], [RING + c, 'ug', 60, .7, U]].concat(L));
  const totem = (c, L) => ({ sh: [4], L: [['impacts/ground-slam', 'ag', 0, .55, U], [RING + c, 'ag', 60, 1.3, U]].concat(L) });
  const law = (c, L) => ({ L: [['wind/sonic-boom' + c, 'ub', 0, .5, { dx: .7 }], [RING + c, 'ug', 60, 1.7, U], [RING + c, 'ug', 220, 2.4, U]].concat(L) });
  const rainOf = (n, L) => Array.from({ length: n }, (_, i) => ['projectiles/arrow-impact', 'ag', -60 + i * 60, .45, { dx: Math.sin(i * 2.4) * (.4 + i * .13), dy: Math.cos(i * 2.4) * (.25 + i * .08), rot: 70, skip: 180 }]).concat(L);

  window.FX_RECIPES = {
    // ---- Blood Knight, Berserker, Paladin, Warrior ----
    sanguine_lance: { lead: 60, line: { k: 'projectiles/holy-lance-flight#cd0a18*.8', s: .8, n: 2, gap: 1.5, ms: 110, over: 1.2 }, sh: [3, 330],
      L: [[BLOOD, 'tb', -210, .36, { dx: -.16 }], ['shadow/shadow-spikes' + RED, 'tg', -30, .45, { dy: .16 }], [CRIT + RED, 'tb', 0, .45]] },
    shared_wounds: { shot: { k: WISP + RED, s: .65, arc: .9, ms: 180 }, F: [[WISP + TEAL, 't', 'u', 0, 320, .65, { arc: -.9 }]],
      L: [[BLOOD, 'tb', -210, .42, { dx: -.16 }], ['holy/regen-aura' + TEAL, 'ug', 320, .95]] },
    reaving_charge: charge(RED, [['melee/axe-smear' + RED, 'tb', -160, .5, { dx: -.32 }], [BLOOD, 'tb', -190, .42, { dx: -.21 }]]),
    zealous_charge: charge(GOLD, [[CRIT + GOLD, 'tb', -70, .6], ['holy/holy-nova', 'tb', -100, .6]]),
    shield_charge: { rush: 1, lead: 180, sh: [5], L: [[DUST, 'og', -180, .8], [DUST, 'mg', -100, .8], ['melee/shield-bash', 'tb', -180, .85, { dx: -.69 }], ['impacts/block-guard', 'tb', -60, .9, { dx: -.43 }], ['wind/air-burst', 'tb', 0, .5, { dx: -.27, dy: .43 }]] },
    come_on_then: { lead: 60, sh: [5], L: [[RING + RED, 'ug', 0, 1.2, U], ['wind/sonic-boom' + RED, 'ub', -60, .7, { dx: .96 }], ['status/berserk', 'ug', 40, .9, { for: 1200 }]] },
    not_yet: { sh: [6], L: [['derived/bk_wavy_purple' + GOLD, 'ug', 0, .97, { for: 1500, under: 1 }], ['derived/bk_big_hit' + GOLD, 'ub', 0, .83], ['holy/halo-crown' + RED, 'uh', 160, .8, { dy: .3, for: 1300 }]] },

    // ---- Bulwark ----
    plant_shield: { lead: 140, sh: [5], L: [['derived/hand_shield', 'ag', 0, 1.3, { for: 1500 }], ['impacts/ground-slam', 'ag', 0, .6], ['holy/barrier-block' + BLU, 'ab', 20, .95], [DOME + BLU, 'ag', 220, .95, { for: 1300 }]] },
    none_shall_pass: { lead: 60, sh: [4], L: [[RING + GOLD, 'ug', 0, 1, U], ['impacts/block-guard', 'ub', -60, 1.1, { dx: .8 }], [DOME + GOLD, 'ug', 60, .68, { for: 1300 }]] },

    // ---- Warlord: the call goes out, then the ones it reaches answer ----
    advance: { lead: 180, L: [['wind/sonic-boom' + GOLD, 'ub', -180, .6, { dx: .9, dy: -.27 }], ['ui/level-up' + GOLD, 'og', -60, .72], [DUST, 'og', 60, .8]] },
    fight_as_one: { near: 8, ally: 1, gap: 60, lead: 140, L: [[SUN, 'ug', -140, 1.3, U], ['ui/star-burst-pickup', 'tb', 0, 1.1], [AURA + GOLD, 'tg', 80, .9]] },
    hold_charge: { near: 5, ally: 1, gap: 60, lead: 140, L: [[SUN, 'ug', -140, 1.2, U], ['impacts/block-guard', 'tb', 0, .9], [AURA + STEEL, 'tg', 60, .85]] },
    doctrine: { L: [['ui/level-up' + GOLD, 'ug', 0, .85], [SUN, 'ug', 80, 1, U], ['derived/ground_banner', 'ug', 120, 1, { dx: -.9, for: 1300 }]] },

    // ---- Zen Archer, Archer's kin, Ranger, Scout ----
    falling_star: { star: 1, foe: 1, lead: 160, sh: [5], F: [['projectiles/magic-missile:solar', 's', 't', -150, 150, .3]],
      L: [['ui/star-burst-pickup', 'tb', -60, 1.1], [CRIT + GOLD, 'tb', 0, .45], [SUN, 'ag', 60, .8, U], ['explosions/firework-burst' + GOLD, 'ag', 0, .6, { dy: -.27, skip: 200 }]] },
    stand_air: { L: [['wind/updraft' + TEAL, 'ug', 0, 1, { for: 1200 }], [LAND, 'ug', 0, .6, U], ['wind/air-burst' + TEAL, 'ug', 60, .5]] },
    spellbreaker_arrow: { L: [[SIGIL + VIO, 'ub', 0, .75], ['derived/frost_arrow' + VIO, 'ub', 60, .9, { dx: .5, for: 900 }], [AURA + ':void', 'ug', 160, .85]] },
    read_ground: { L: [['derived/reach_ring', 'ug', 0, 1.2, U], ['derived/watch', 'ub', 60, .8, { for: 700 }], ['nature/leaf-storm', 'ug', 120, .7]] },

    // ---- Tracker ----
    drive_prey: { o: 'quarry', shot: { k: 'projectiles/arrow-flight', to: 'g', at: 'o', arc: .3 }, L: [['projectiles/arrow-impact', 'og', 0, .7, { skip: 180 }], ['smoke/dust-puff', 'og', 0, .8]] },
    spring_trap: { shot: { k: 'projectiles/arrow-flight', to: 'g', arc: .3 }, sh: [3], L: [['projectiles/arrow-impact', 'ag', 0, .7, { skip: 180 }], ['impacts/metal-clang', 'ag', 0, 1, { dy: -.2 }]] },
    reposition: { hide: 1, L: [['smoke/dust-puff', 'og', 0, .7], ['arcane/rune-trap' + ORG, 'ag', 160, .8, { rng: [0, 9], under: 1 }], [LAND, 'ag', 160, .6]] },

    // ---- Siegebreaker ----
    powder_keg: { shot: { k: 'derived/hand_keg', arc: 1.2, ms: 200, to: 'g' }, L: [[LAND, 'ag', 0, .6]] },
    keg_boom: { sh: [9], L: [['explosions/barrel-explosion', 'ag', 0, .95, { dy: .16, skip: 70 }], [RING + ORG, 'ag', 0, 1, U]] },

    // ---- Assassin, Shadowmage, Shadowknight ----
    throwing_knives: { shot: { k: 'derived/hand_knife', s: .8, n: 3, gap: 90, spin: -60, ms: 120 }, L: [['impacts/hit-spark', 'tb', -80, .4, { dy: -.2 }], ['impacts/hit-spark', 'tb', 10, .4], ['impacts/hit-spark', 'tb', 100, .4, { dy: .2 }], ['derived/bk_blood_impact', 'tb', 90, .76]] },
    way_out: { L: [['shadow/void-rift', 'ub', 0, .6, U], ['shadow/shadow-step', 'ug', 60, .8]] },
    arcane_shiv: { shot: { k: 'derived/hand_knife' + VIO, s: 1.1, ms: 110 }, F: [[WISP + BLU, 't', 'u', 160, 380, .45, { arc: .7 }]],
      L: [['shadow/shadow-burst', 'tb', -70, .36], [CRIT + VIO, 'tb', -70, .42], ['ui/mana-pickup', 'ub', 480, 1]] },
    trade_shadows: { L: [['shadow/void-rift', 'ob', 0, .62], ['shadow/void-rift', 'ab', 0, .62], ['shadow/shadow-step', 'og', 60, .6], ['shadow/shadow-step', 'ag', 60, .6]] },
    shadow_double: { hide: 1, L: [['shadow/void-rift', 'ab', 0, .62, { for: 420 }], ['shadow/shadow-step', 'ab', 0, .7, { dy: .27, skip: 300 }]] },
    black_mantle: { L: [['shadow/void-rift', 'ub', 0, .8, U], ['shadow/shadow-tendrils', 'ug', 70, .9], [AURA + ':void', 'ug', 200, 1, { for: 1200 }]] },

    // ---- Wizard, Enchanter, Necromancer ----
    linger: { L: [['arcane/magic-circle', 'ug', 0, .9, U], ['ambient/magic-motes:solar' + VIO, 'ub', 120, .8, { for: 1000 }]] },
    skyfall: { L: [['arcane/magic-circle:ember', 'ug', 0, .9, U], ['fire/fire-cast', 'uh', 20, .8], ['ambient/rising-embers', 'ug', 200, .7, { for: 1300 }]] },
    puppet_string: { lead: 200, L: [['arcane/arcane-rain', 'og', -200, .45, { skip: 180 }], ['status/confused' + PINK, 'og', 0, .9, { for: 900 }], ['arcane/dispel' + PINK, 'ob', -60, .5]] },
    shared_fate: { lead: 200, F: [[WISP + PINK, 'o', 'a', 60, 300, .55, { arc: .6 }], [WISP + PINK, 'a', 'o', 60, 300, .55, { arc: -.6 }]],
      L: [[SIGIL + PINK, 'ob', -200, .65], [SIGIL + PINK, 'ab', -200, .65], [CRIT + PINK, 'ob', 360, .4], [CRIT + PINK, 'ab', 360, .4]] },
    grave_toll: { lead: 200, F: [[WISP + VIO, 'o', 'a', 0, 380, .55, { n: 3, gap: 100, arc: .5 }]],
      L: [['shadow/void-rift', 'ob', -200, .62, U], ['shadow/shadow-tendrils', 'og', -160, .8], ['holy/regen-aura' + VIO, 'ag', 380, .9], ['derived/shield' + VIO, 'ab', 460, .95, { for: 900 }]] },

    // ---- Spellbow, Stormcaller, Warden, Druid: the way there, and the arrival ----
    waymark_arrow: { shot: { k: 'derived/frost_arrow' + VIO, s: .9, arc: .9, to: 'g', ms: 140 }, L: [['arcane/rune-trap' + BLU, 'ag', 0, .9, { rng: [0, 9], under: 1 }], ['arcane/blink-out', 'ug', 60, .8], ['arcane/teleport-in' + VIO, 'ag', 160, 1.1]] },
    stopped_arrow: { shot: { k: 'derived/frost_arrow' + VIO, s: .9, ms: 120 }, L: [['arcane/time-stop', 'ab', 0, .3], ['derived/frost_arrow' + VIO, 'ab', 0, .9, { for: 1100 }]] },
    ride_lightning: { lead: 160, sh: [5], L: [['lightning/storm-field', 'ug', -160, .62, U], ['lightning/static-burst', 'ub', -120, .5], ['lightning/lightning-strike', 'ag', -60, .7], ['lightning/storm-field', 'ag', 0, .62, U]] },
    eye_storm: { lead: 220, sh: [4], L: [['lightning/thunder-cloud', 'ah', -220, 1.3, { dy: .37, for: 1500 }], ['wind/vacuum-pull', 'ab', -220, .9], ['lightning/lightning-strike', 'ag', 0, .75], ['lightning/static-burst', 'ab', 40, .6]] },
    root_walk: { lead: 160, L: [['nature/leaf-storm', 'ug', -160, .62], ['nature/vine-snare', 'ag', -60, .8], ['nature/leaf-storm', 'ag', 0, .62]] },
    living_wall: { lead: 60, gap: 70, sh: [4], L: [['nature/fissure', 'ug', -60, .9, { dx: .9 }], ['nature/thorn-wall', 'wg', 0, .55, { dy: .16 }], ['nature/vine-snare', 'wg', 160, .9], ['nature/leaf-storm', 'ab', 80, 1.1]] },
    seedling: { shot: { k: 'ui/star-burst-pickup' + GRN, s: .5, arc: .9, to: 'g', ms: 160 }, L: [['nature/sprout-burst', 'ag', 0, .9], ['nature/leaf-storm', 'ag', 60, .6]] },
    tree_of_life: { L: [['nature/sprout-burst', 'ag', 0, 1], ['arcane/portal-summon:venom', 'ag', 140, .95, { dy: .16 }], ['nature/pollen-drift', 'ag', 400, 1, { for: 1500 }]] },

    // ---- Cleric, Shaman, Ascetic, Songweaver ----
    last_rites: { L: [['holy/shield-bubble', 'ag', 0, .6, { for: 900 }], [SUN, 'ag', 60, 1.2, U], ['ambient/magic-motes:solar', 'ab', 0, .9, { for: 1200 }]] },
    walk_spirits: { lead: 140, F: [[WISP + TEAL, 'o', 'a', -60, 300, .6, { n: 3, gap: 80, arc: .5 }]], L: [['arcane/magic-circle:spirit', 'og', -140, .7, U], ['arcane/magic-circle:spirit', 'ag', 160, .7, U], [LAND, 'ag', 240, .6]] },
    break_totem: { lead: 210, sh: [6], L: [['arcane/magic-circle:spirit', 'ag', -210, .7, U], ['impacts/rock-shatter', 'ag', -140, 1, { dy: -.27 }], ['fire/lava-burst', 'ag', -210, .8], [RING + ORG, 'ag', 0, 1.1, U]] },
    sever: { near: 1, foe: 1, lead: 180, sh: [5], L: [[RING + TEAL, 'ug', -60, 1.3, U], [CRIT + ':spirit', 'ub', -130, .8], ['arcane/shield-shatter' + TEAL, 'ub', -180, 1], [CRIT + ':spirit', 'tb', 0, .45]] },
    play_us_on: { L: [[SUN, 'ug', 0, 1.2, U], [SUN, 'ug', 170, 1.7, U], ['status/haste' + GOLD, 'ug', 60, .9]] },

    // ---- Crier and Reckoner: words and coin, not arrows ----
    cr_read_charges: { lead: 220, sh: [3], L: [['wind/sonic-boom' + GOLD, 'ub', -220, .55, { dx: .9, dy: -.27 }], [SIGIL + GOLD, 'tb', -160, .65], [CRIT + GOLD, 'tb', -60, .5]] },
    cr_name_outlaw: { lead: 220, L: [['wind/sonic-boom' + GOLD, 'ub', -220, .55, { dx: .9, dy: -.27 }], [SIGIL + RED, 'tb', -200, .8], ['status/target-mark' + RED, 'tb', 160, .6, { for: 1100 }]] },
    rk_lien: { shot: { k: 'ui/coin-pickup', s: .8, arc: .9, ms: 180 }, L: [[SIGIL + GOLD, 'tb', 0, .75], ['derived/pin' + GOLD, 'tg', 80, 1, { for: 1100 }]] },

    // ==== Phase 3: finishers and strikes ====
    // ---- Squire, Scout ----
    slash: { lead: 200, sh: [2], L: [[SLASH, 'tb', -200, .75, { dx: -.27 }], [SPARK, 'tb', -80, .9]] },
    shield_bash: { lead: 160, sh: [5], L: [['melee/shield-bash', 'tb', -160, .85, { dx: -.64 }], ['impacts/block-guard', 'tb', -60, .8, { dx: -.37 }]] },
    shortbow: { lead: 180, sh: [2], L: [['melee/dagger-slash' + BLU, 'tb', -180, 1, { dx: -.27, dy: .4 }], ['smoke/dust-puff', 'tg', -100, .6], ['status/slowed', 'tg', 120, .9, { for: 1000 }]] },
    hit_and_fade: { lead: 180, sh: [2], L: [['melee/dagger-slash', 'tb', -180, 1.1, { dx: -.27 }], [SPARK, 'tb', -80, .8], [DUST, 'ug', 160, .8]] },

    // ---- Warrior ----
    pommel: { lead: 210, sh: [3], L: [[SLASH + ORG, 'tb', -210, .75, { dx: -.27 }], ['impacts/metal-clang', 'tb', -60, 1], ['arcane/shield-shatter' + STEEL, 'tb', -120, .7]] },
    cleave: { lead: 180, gap: 60, sh: [5], L: [[ARC + STEEL, 'ab', -120, 1.05], [SPARK, 'tb', -80, .9], [CRIT + WHT, 'tb', -30, .45]] },
    execute: { lead: 240, sh: [6], L: [[ARC + WHT, 'tb', -120, .62, { dx: -.37 }], ['derived/bk_impact_white', 'tb', 0, .97], [CRIT, 'tb', -30, .6]] },
    shatter: { lead: 180, sh: [6], L: [[ARC + WHT, 'tb', -120, .6, { dx: -.27 }], ['arcane/shield-shatter' + BLU, 'tb', -140, 1.25, { dy: .43 }], ['impacts/rock-shatter', 'tb', -90, .9]] },
    break_line: { lead: 210, sh: [6], L: [[SLASH, 'tb', -210, .8, { dx: -.27 }], ['wind/sonic-boom', 'tb', -180, .55], [DUST, 'tg', 60, 1]] },

    // ---- Bulwark, Warden, Warlord ----
    slam: { lead: 160, sh: [7], L: [['melee/shield-bash', 'tb', -160, 1, { dx: -.69 }], ['impacts/ground-slam', 'tg', 0, .7], ['status/stun-stars', 'th', 160, .8, { for: 900 }]] },
    rampart_strike: { lead: 180, sh: [5], L: [[ARC + BLU, 'tb', -120, .6, { dx: -.27 }], ['scifi/shield-hit', 'tg', -60, .75], [CRIT + BLU, 'tb', -70, .5]] },
    crushing: { lead: 240, sh: [8], L: [['impacts/ground-slam', 'tg', 0, .85], ['derived/bk_big_hit', 'tb', 0, 1], ['impacts/crater-impact', 'tg', -50, .8, { under: 1 }]] },
    battering_charge: { lead: 200, gap: 90, sh: [8], L: [[DUST, 'ug', -200, .9], ['melee/shield-bash', 'tb', -160, .9, { dx: -.64 }], ['impacts/crater-impact', 'tg', -10, .7, { under: 1 }], [LAND, 'tg', 0, .7]] },
    knotted_fist: { lead: 180, sh: [5], L: [['nature/vine-snare', 'tg', -180, .9], ['impacts/punch-hit' + GRN, 'tb', -60, 1.3], ['impacts/wood-splinter', 'tb', -60, 1.2]] },
    earthshaker: { lead: 240, gap: 60, sh: [9], L: [['impacts/crater-impact', 'ug', -110, 1.2, { under: 1 }], ['impacts/ground-slam', 'ug', -30, 1.2], ['nature/earth-spike', 'tg', -100, .5]] },
    command_strike: { lead: 180, sh: [3], L: [[ARC + GOLD, 'tb', -120, .62, { dx: -.27 }], [CRIT + GOLD, 'tb', -70, .5], ['derived/orders', 'th', 120, .9, { for: 1100 }]] },
    banner_plant: { lead: 180, sh: [3], L: [[ARC + WHT, 'tb', -120, .6, { dx: -.27 }], [SPARK, 'tb', -80, .8], ['impacts/ground-slam', 'ug', 240, .6], [SUN, 'ug', 260, 1.1, U]] },
    overrun: { lead: 160, gap: 110, sh: [4], L: [['fire/fire-dash' + GOLD, 'tg', -150, .6, { dy: -.21 }], [CRIT + GOLD, 'tb', -70, .42], [DUST, 'ug', -160, .9]] },

    // ---- Rogue, Assassin ----
    backstab: { lead: 180, sh: [4], L: [['melee/dagger-slash' + VIO, 'tb', -180, 1.2, { dx: -.27 }], [CRIT + VIO, 'tb', -70, .55], [BLOOD, 'tb', -170, .36, { dx: -.16 }]] },
    cheap_shot: { lead: 180, sh: [3], L: [['smoke/dust-puff', 'tb', -140, .7], ['impacts/punch-hit', 'tb', -60, 1.2, { dx: -.27 }], ['impacts/metal-clang', 'tg', 100, .8], ['status/stun-stars', 'th', 120, .8, { for: 900 }]] },
    fan_knives: { shot: { k: 'derived/hand_knife', s: .8, each: 1, ms: 130, spin: -60 }, L: [[SPARK, 'tb', -80, .7], ['derived/bk_blood_impact', 'tb', 0, .69]] },
    lift: { lead: 200, sh: [2], F: [['ui/gem-pickup' + GOLD, 't', 'u', 80, 360, .9, { arc: 1 }]], L: [['smoke/dust-puff', 'tg', -160, .6], ['ui/star-burst-pickup' + GOLD, 'tb', -200, 1]] },
    hidden_blade: { lead: 160, sh: [2], L: [['melee/spear-thrust' + WHT, 'tb', -120, .8, { dx: -.48 }], ['derived/bk_blood_impact', 'tb', 0, .66], ['ui/treasure-glint', 'tb', 0, .7, { for: 300 }]] },
    shadowstep: { rush: 1, lead: 260, sh: [4], L: [['shadow/shadow-step', 'ob', -260, .7, { dy: .21, skip: 240 }], ['shadow/shadow-step', 'ub', -260, .7, { dy: .21, skip: 240 }], ['melee/dagger-slash' + VIO, 'tb', -180, 1.2, { dx: -.16 }], [CRIT + VIO, 'tb', -60, .5], [BLOOD, 'tb', -170, .36, { dx: -.16 }]] },
    eviscerate: { lead: 320, sh: [4], L: [['melee/rapier-flurry' + RED, 'tb', -320, .9, { dx: -.82 }], ['melee/dagger-slash' + RED, 'tb', -180, 1.1], [BLOOD, 'tb', -170, .45, { dx: -.21 }]] },
    garrote: { lead: 240, sh: [2], L: [['melee/whip-crack' + RED, 'tb', -240, .7, { dx: -.69, dy: -.43 }], ['ui/click-ripple' + RED, 'tb', -120, 1.1, { dy: -.53 }], ['derived/grievous', 'th', 160, .9, { for: 1000 }]] },
    coup_de_grace: { lead: 460, sh: [5], L: [['status/target-mark' + RED, 'tb', -460, .6, { for: 400 }], ['melee/scythe-reap' + RED, 'tb', -140, .62, { dy: .37 }], ['derived/bk_impact_white', 'tb', 0, .91], [BLOOD, 'tb', -170, .5, { dx: -.21 }]] },

    // ---- Monk, Ascetic, Zen Archer ----
    palm: { lead: 180, sh: [2], L: [['ui/click-ripple' + JADE, 'tb', -180, 1.1], ['ui/click-ripple' + JADE, 'tb', -90, 1.5], ['impacts/punch-hit' + JADE, 'tb', -60, .9], ['status/slowed', 'tg', 160, .8, { for: 900 }]] },
    flurry: { lead: 80, L: [['melee/rapier-flurry' + BLU, 'tb', -80, .8, { dx: -.6, rng: [2, 6] }], ['impacts/punch-hit', 'tb', -60, .95]] }, // played once for each strike
    tiger_pounce: { lead: 200, sh: [5], L: [[LAND, 'tg', -200, .6], ['melee/shadow-claw' + ORG, 'tb', -150, 1.35], [CRIT + ORG, 'tb', -40, .55]] },
    chi_wave: { lead: 80, line: { k: 'wind/wind-blade' + JADE, s: 1, ms: 95, over: .5 }, L: [[DUST + JADE, 'ug', -80, 1], ['water/tidal-wave' + JADE, 'tg', -240, .8, { dy: .16 }], [CRIT + JADE, 'tb', -70, .45]] },
    force_palm: { lead: 200, sh: [7], L: [['wind/sonic-boom' + BLU, 'tb', -180, .6, { dx: .16 }], ['derived/bk_big_hit' + BLU, 'tb', -20, .76], [RING + BLU, 'tg', 60, .7, U]] },
    whirlwind_kick: { lead: 280, gap: 60, sh: [3], L: [['wind/tornado', 'ug', -280, 1.05, { for: 760, under: 1 }], ['melee/spin-slash', 'ub', -160, .95, { dy: .21 }], [LAND, 'ug', -160, .8, U], [SPARK, 'tb', -80, .7]] },
    soul_palm: { lead: 160, sh: [2], F: [[WISP + TEAL, 't', 'l', 120, 340, .45, { arc: .5 }]], L: [['impacts/punch-hit' + TEAL, 'tb', -60, 1], [CRIT + ':spirit', 'tb', -70, .5], ['ambient/magic-motes:spirit', 'tb', 60, .7, { for: 800 }], ['holy/regen-aura' + TEAL, 'lg', 440, .8]] },
    transference: { lead: 200, sh: [4], F: [[WISP + TEAL, 't', 'l', 140, 360, .6, { n: 3, gap: 100, arc: .5 }]], L: [['shadow/shadow-tendrils' + TEAL, 'tg', -160, .7], ['impacts/punch-hit' + TEAL, 'tb', -60, 1.2], [CRIT + ':spirit', 'tb', -70, .6], ['holy/regen-aura' + TEAL, 'lg', 480, 1]] },
    dragon_palm: { lead: 420, sh: [6], L: [['derived/bk_wavy_blue' + JADE, 'ug', -420, .91, { for: 420, under: 1 }], ['wind/sonic-boom' + JADE, 'tb', -180, .62, { dx: .16 }], ['derived/bk_big_hit' + JADE, 'tb', -20, .93], [RING + JADE, 'tg', 60, .7, U]] },
    gale_shot: { lead: 210, sh: [4], L: [['wind/wind-gust', 'tb', -210, .9], ['melee/spear-thrust' + TEAL, 'tb', -120, 1, { dx: -.64 }], [SPARK, 'tb', -80, .8]] },
    flying_kick: { lead: 200, sh: [5], L: [['wind/wind-gust', 'ub', -200, .7, { dx: .8 }], ['wind/sonic-boom', 'tb', -180, .5], ['impacts/punch-hit', 'tb', -60, 1.4], [LAND, 'tg', -100, .7]] },
    gale_sweep: { lead: 200, gap: 80, F: [['wind/wind-blade', 'u', 'a', -160, 320, .9]], L: [['wind/wind-gust', 'tb', -190, .95, { dx: .3 }], [SPARK, 'tb', -80, .6]] },
    heavens_descent: { rush: 1, lead: 260, sh: [8], L: [[LAND, 'og', -260, .6], ['holy/divine-beam' + TEAL, 'tg', -260, .95], ['impacts/ground-slam', 'tg', 0, .85, { dx: -.21 }], [CRIT + TEAL, 'tb', -70, .6]] },
    cloud_step_shot: { lead: 200, sh: [2], L: [['melee/spear-thrust' + WHT, 'tb', -120, .95, { dx: -.64 }], ['smoke/dust-puff' + WHT, 'ug', -100, .9, U], [SPARK, 'tb', -80, .8], ['wind/updraft' + TEAL, 'ug', 100, .9, { for: 800 }]] },

    // ---- Berserker, Blood Knight ----
    axe: { lead: 170, sh: [5], L: [['melee/axe-smear' + ORG, 'tb', -160, .5, { dx: -.27 }], [CRIT + RED, 'tb', -70, .45], ['impacts/ground-slam', 'tg', 0, .5]] },
    reckless: { lead: 180, sh: [7], L: [[ARC + RED, 'tb', -120, .75, { dx: -.27 }], [ARC + ORG, 'tb', -10, .6, { flip: 1 }], [CRIT + ORG, 'tb', -70, .5]] },
    rending: { lead: 170, gap: 80, sh: [5], L: [['melee/axe-smear' + RED, 'ab', -160, .7], ['melee/shadow-claw' + RED, 'tb', -110, 1.1], [BLOOD, 'tb', -150, .36]] },
    hemorrhage: { lead: 220, sh: [4], L: [['melee/axe-smear' + RED, 'tb', -160, .5, { dx: -.27 }], ['derived/bk_blood_impact', 'tb', -20, 1], ['water/water-geyser' + RED, 'tg', 30, .55], ['status/bleeding', 'tg', 420, .8, { for: 1100 }]] },
    exsanguinate: { lead: 220, sh: [3], F: [[WISP + RED, 't', 'u', 180, 340, .5, { n: 4, gap: 90, arc: .4 }]], L: [['melee/axe-smear' + RED, 'tb', -160, .5, { dx: -.27 }], [BLOOD, 'tb', -190, .42, { dx: -.16 }], [AURA + RED, 'ug', 480, .95]] },
    crimson_tithe: { lead: 210, sh: [3], F: [[WISP + RED, 't', 'u', 160, 320, .6, { n: 2, gap: 120, arc: .6 }]], L: [[ARC + RED, 'tb', -120, .65, { dx: -.27 }], [BLOOD, 'tb', -210, .42], ['holy/regen-aura' + RED, 'ug', 480, .9]] },
    crimson_reaping: { lead: 200, gap: 60, sh: [4], L: [[ARC + RED, 'ab', -120, 1.05], [BLOOD, 'tb', -190, .4, { dx: -.16 }]] },
    bloodbath: { lead: 210, gap: 60, sh: [4], L: [['melee/spin-slash' + RED, 'ub', -140, .95, { dy: .16 }], [RING + RED, 'ug', 20, .95, U], [BLOOD, 'tb', -210, .4]] },
    reckoning: { lead: 200, gap: 80, sh: [9], L: [[ARC + RED, 'ab', -120, .7, { dx: -.27 }], ['fire/lava-burst' + RED, 'ag', -170, 1], [RING + RED, 'ag', 40, 1.2, U], ['shadow/shadow-spikes' + RED, 'tg', -20, .5], [BLOOD, 'tb', -170, .45]] },

    // ---- Paladin, Shadowknight, Tracker, Ranger, Beastlord ----
    holy_strike: { lead: 180, sh: [3], L: [[ARC + GOLD, 'tb', -120, .58, { dx: -.27 }], ['holy/holy-smite', 'tg', -40, .72]] },
    soul_leech: { lead: 180, sh: [3], F: [[WISP + VIO, 't', 'u', 220, 360, .55, { n: 3, gap: 110, arc: .4 }]], L: [['shadow/shadow-tendrils', 'tg', -150, .8], [ARC + VIO, 'tb', -120, .58, { dx: -.27 }], [CRIT + ':void', 'tb', -50, .65]] },
    viper: { lead: 180, sh: [2], L: [['melee/spear-thrust' + GRN, 'tb', -120, .8, { dx: -.82 }], [SPARK + ':venom', 'tb', -80, .8], ['projectiles/acid-glob-impact' + GRN, 'tb', -50, .8, { dy: .21 }], ['ambient/magic-motes:venom', 'tb', 240, .7, { for: 1000 }]] },
    hunt_shot: { lead: 300, sh: [3], L: [['status/target-mark' + ORG, 'tb', -300, .5, { for: 420 }], ['melee/spear-thrust' + ORG, 'tb', -120, .95, { dx: -.64 }], [BLOOD, 'tb', -180, .34]] },
    silencing_arrow: { lead: 200, sh: [2], L: [['nature/leaf-storm', 'tb', -200, .7], ['melee/dagger-slash' + GRN, 'tb', -180, 1.1, { dx: -.27 }], ['status/silenced', 'th', 120, .9, { dy: .21, for: 1000 }]] },
    hawkeye_shot: { lead: 220, sh: [4], L: [[ARC + GRN, 'tb', -120, .6, { dx: -.27 }], ['derived/bk_impact_white', 'tb', 0, .84], [CRIT + GRN, 'tb', -70, .5]] },
    feral_rend: { lead: 180, sh: [4], L: [['melee/shadow-claw' + ORG, 'tb', -150, 1.3], ['melee/shadow-claw' + RED, 'tb', -40, 1.3, { flip: 1 }], [BLOOD, 'tb', -90, .4]] },
    rampage_order: { lead: 220, sh: [5], L: [[DUST, 'ug', -220, .8], ['melee/shadow-claw' + TEAL, 'tb', -150, 1.3], ['melee/shadow-claw' + ORG, 'tb', -70, 1.3, { flip: 1 }], [CRIT + ORG, 'tb', -10, .7], [BLOOD, 'tb', -130, .4]] },
    sic_em: { lead: 200, sh: [4], L: [[DUST, 'tg', -200, .8, { dx: -1.2 }], ['melee/shadow-claw' + TEAL, 'tb', -150, 1.2], [CRIT + TEAL, 'tb', -70, .45]] },
    savage_pounce: { rush: 1, lead: 200, sh: [5], L: [[DUST, 'og', -200, .8], [LAND, 'ug', -120, .7], ['melee/shadow-claw' + ORG, 'tb', -150, 1.3], ['melee/shadow-claw' + TEAL, 'tb', 0, 1.1, { flip: 1 }], [BLOOD, 'tb', -130, .4]] },

    // ---- Marksman; Witch-hunter, Reckoner ----
    snipe: { lead: 440, shot: { k: 'derived/bolt_flight' + GOLD, s: 1.1, ms: 50, per: 14 }, sh: [4], L: [['status/target-mark', 'tb', -540, .62, { for: 500 }], ['scifi/muzzle-flash', 'ub', -110, .6, { dx: .69 }], ['derived/bk_impact_white', 'tb', -20, 1], [CRIT, 'tb', -70, .55]] },
    wh_hunters_cut: { lead: 220, sh: [4], L: [['fire/incinerate' + TEAL, 'tg', -200, .9], [ARC + WHT, 'tb', -120, .65, { dx: -.27 }], [CRIT + TEAL, 'tb', -70, .45]] },
    wh_burn_charge: { lead: 200, gap: 60, sh: [5], L: [['melee/spin-slash' + TEAL, 'ub', -140, .95, { dy: .16 }], ['fire/flame-ring' + TEAL, 'ug', -60, .8, U], ['fire/incinerate' + TEAL, 'tg', -160, .75]] },
    wh_pyre: { lead: 200, sh: [6], L: [[ARC + ORG, 'tb', -120, .6, { dx: -.21 }], ['fire/fire-pillar', 'tg', -90, .72], ['fire/ground-flames', 'tg', 400, .8, { for: 1100 }]] },
    rk_ledger_strike: { lead: 180, sh: [2], L: [['melee/dagger-slash' + GOLD, 'tb', -180, 1.1, { dx: -.27 }], [SPARK, 'tb', -80, .7], [SIGIL + GOLD, 'tb', 0, .5]] },
    rk_garnish: { lead: 180, sh: [2], F: [['ui/coin-pickup', 't', 'u', 100, 360, .7, { n: 2, gap: 110, arc: .8 }]], L: [['melee/dagger-slash' + GOLD, 'tb', -180, 1.1, { dx: -.27 }], ['ui/coin-pickup', 'tb', -40, 1.2]] },

    // ==== Phase 4: stances, coatings, orders and support ====
    // ---- Squire, Scout ----
    brace: { sh: [2], L: [[LAND, 'ug', 0, .7, U], ['impacts/block-guard', 'ub', 0, .9, { dx: .5 }], [DOME + STEEL, 'ug', 80, .55, { for: 900 }]] },
    rally: { lead: 120, L: [['wind/sonic-boom' + GOLD, 'ub', -120, .45, { dx: .7 }], ['wind/updraft' + GOLD, 'tg', 60, .9, { for: 800 }], ['ui/level-up' + GOLD, 'tg', 40, .65]] },
    second_wind: { L: [['wind/air-burst' + GRN, 'ug', 0, .5], ['wind/updraft' + GRN, 'ug', 40, .85, { for: 800 }], ['ui/heal-plus', 'ub', 160, .8]] },
    cover_me: { L: [[DUST, 'ug', 0, .8], [DUST, 'tg', 0, .8, { flip: 1 }], ['impacts/block-guard', 'ub', 340, .9], [DOME + BLU, 'ug', 340, .62, { for: 900 }]] }, // the ally lands where the caster stood
    quickstep: { dash: 1, L: [[DUST, 'og', 0, .9], ['wind/wind-gust', 'ob', 0, .55], ['status/haste', 'ag', 0, .8]] },
    pocket_sand: { lead: 120, L: [['smoke/dust-puff' + GOLD, 'ub', -120, .6, { dx: .6 }], ['smoke/dust-puff' + BRN, 'tb', -40, .95, { dy: -.5 }], ['derived/blind', 'th', 120, .9, { for: 900 }]] },
    // ---- Warrior, Bulwark ----
    riposte_stance: { L: [['holy/shield-bubble' + STEEL, 'ug', 0, .62, { for: 900 }], ['impacts/parry' + STEEL, 'ub', 260, .72, { dx: .43 }]] },
    breaker_stance: { L: [['derived/bk_wavy_purple' + ORG, 'ug', 0, .74, { dy: .16, for: 1000, under: 1 }], ['impacts/parry' + ORG, 'ub', 200, .95]] },
    vanguard_stance: { L: [['derived/bk_wavy_blue' + BLU, 'ug', 0, 1, { dy: .16, for: 1000, under: 1 }], ['wind/wind-gust' + BLU, 'ub', 60, .8, { dx: .21 }]] },
    step_in: { dash: 1, L: [[DUST, 'og', 0, .9], [LAND, 'ag', 0, .7], [SPARK, 'ab', 0, .5]] },
    fortify: { sh: [4, 260], L: [['status/petrified', 'ug', 0, .85], ['impacts/ground-slam', 'ug', 260, .6, U], [DOME + STEEL, 'ug', 300, .62, { for: 1000 }]] },
    hold: { sh: [3], L: [['impacts/ground-slam', 'ug', 0, .65, U], [RING + STEEL, 'ug', 0, 1.1, U], ['derived/unmovable', 'ug', 120, .9, { for: 900 }]] },
    phalanx: { gap: 60, sh: [5, 60], L: [['impacts/ground-slam', 'wg', 0, .55, U], ['holy/barrier-block' + BLU, 'wb', 0, .85], ['impacts/block-guard', 'wb', 80, .7]] },
    bastion_call: { lead: 220, F: [[WISP + BLU, 'u', 't', -220, 220, .6, { arc: .5 }]], L: [['wind/vacuum-pull' + BLU, 'tb', -120, .6], [DUST, 'tg', 0, .9], [DOME + BLU, 'tg', 160, .62, { for: 900 }]] },
    // ---- Rogue, Monk, Berserker, Blood Knight ----
    slip: { dash: 1, L: [['smoke/dust-puff' + INK, 'ob', 0, .9], ['shadow/shadow-step', 'ab', 0, .6, { dy: .25 }]] },
    poison_coat: { L: [['melee/dagger-slash' + GRN, 'ub', 0, .8, { dx: .7 }], ['derived/sickened' + GRN, 'ug', 120, .8, { dx: .7, dy: -.2, for: 800 }], ['ambient/magic-motes:venom', 'ub', 100, .6, { dx: .5, for: 900 }]] },
    sapping_coat: { L: [['melee/dagger-slash' + BLU, 'ub', 0, .8, { dx: .7 }], ['ui/mana-pickup', 'ub', 120, .40, { dx: .6 }], ['ambient/magic-motes:frost', 'ub', 100, .6, { dx: .5, for: 900 }]] },
    dazing_coat: { L: [['melee/dagger-slash' + YEL, 'ub', 0, .8, { dx: .7 }], ['lightning/static-burst' + YEL, 'ub', 120, .35, { dx: .7 }], ['ambient/magic-motes:solar', 'ub', 100, .6, { dx: .5, for: 900 }]] },
    vanish: { L: [['smoke/smoke-screen' + INK, 'ug', 0, .5, { dy: .16 }], ['impacts/death-poof', 'ub', 40, 1.2, { dy: .16, skip: 70 }]] },
    wind_step: { dash: 1, L: [['wind/wind-gust' + JADE, 'ob', 0, .7], ['wind/wind-gust' + JADE, 'mb', -40, .8], [LAND, 'ag', 0, .6]] },
    chakra: { L: [['wind/air-burst' + TEAL, 'ug', 0, .5], ['scifi/cloak-shimmer' + TEAL, 'ug', 60, .95, { for: 1000 }]] },
    mantis_stance: { L: [['nature/leaf-storm' + GRN, 'ub', 0, .75, { dy: .16 }], ['derived/bk_electric_ring' + GRN, 'ub', 160, 1, { for: 900, under: 1 }]] },
    willow_stance: { L: [['nature/leaf-storm', 'ub', 0, .95, { dy: .27 }], ['wind/updraft' + TEAL, 'ug', 120, .85, { for: 900 }]] },
    reckless_stance: { sh: [4, 70], L: [['derived/bk_wavy_purple' + RED, 'ug', 0, 1, { dy: .21, for: 1000, under: 1 }], [RING + RED, 'ug', 90, .8, U], ['status/berserk', 'ug', 100, .85, { for: 1000 }]] },
    open_vein: { L: [[BLOOD, 'ub', 0, .34], ['status/bleeding', 'ug', 200, .8, { for: 800 }], ['derived/bk_wavy_purple' + RED, 'ug', 220, .74, { for: 900, under: 1 }]] },
    crimson_aegis: { L: [[BLOOD, 'ub', 0, .3], [AURA + RED, 'ug', 40, .95], ['fire/fire-cast' + RED, 'uh', 100, .8, { dx: .64, dy: .16 }]] },
    sanguine_ward: { lead: 260, F: [[WISP + RED, 'u', 't', -260, 260, .7, { arc: .6 }]], L: [[BLOOD, 'ub', -260, .28], [AURA + RED, 'tg', 0, .9], [DOME + RED, 'tg', 60, .6, { for: 900 }]] },
    death_defiance: { L: [[BLOOD, 'ub', 0, .32], ['derived/bk_wavy_purple' + '#960a1e', 'ug', 220, .81, { dy: .16, for: 1000, under: 1 }], ['holy/halo-crown' + RED, 'uh', 320, .8, { dy: .32, for: 1000 }]] },
    blood_price: { lead: 260, F: [[WISP + RED, 'u', 't', -260, 260, .6, { n: 2, gap: 90, arc: .7 }]], L: [[BLOOD, 'ub', -260, .34], ['derived/shield' + RED, 'tb', 0, .9], ['status/bleeding' + RED, 'tg', 60, .7, { for: 800 }]] },
    // ---- Archer, Marksman, Tracker, Siegebreaker, Zen Archer, Ranger ----
    quiver: { L: [['ui/star-burst-pickup' + ORG, 'ub', 0, .8, { dx: -.4, dy: -.3 }], ['projectiles/arrow-flight', 'ub', 40, .8, { dx: .3, rot: -60, for: 500 }], [SPARK, 'ub', 200, .5, { dx: .4, dy: -.4 }]] },
    steady_aim: { L: [['status/target-mark' + GOLD, 'ub', 0, 1, { for: 320 }], ['status/target-mark' + GOLD, 'ub', 320, .7, { for: 320 }], ['ui/treasure-glint', 'ub', 600, .8, { dx: .69, dy: -.16, rng: [0, 9] }]] },
    relocate: { dash: 1, L: [[DUST, 'og', 0, .8], ['status/target-mark' + GOLD, 'ab', 0, .6, { for: 420 }]] },
    dig_in: { sh: [5, 180], L: [['status/petrified' + STEEL, 'ug', 0, .8], ['impacts/crater-impact', 'ug', 160, .8, U], [LAND, 'ug', 180, .9]] },
    reload: { L: [['impacts/metal-clang', 'ub', 60, .8, { dx: .53 }], ['smoke/steam-vent', 'ub', 160, .6, { dx: .53 }], ['impacts/metal-clang', 'ub', 300, .8, { dx: .53 }], ['status/haste', 'ug', 0, .8]] },
    lofty_focus: { L: [['wind/updraft' + TEAL, 'ug', 0, 1, { for: 1000 }], ['derived/watch', 'ub', 200, .8, { for: 800 }], ['ui/treasure-glint', 'uh', 200, .7, { for: 500 }]] },
    skyward_leap: { dash: 1, L: [['wind/air-burst' + TEAL, 'og', -60, .7], ['wind/updraft' + TEAL, 'og', 0, 1], [LAND, 'ag', 0, .9], [RING + TEAL, 'ag', 0, .6, U]] },
    camouflage: { L: [['nature/sprout-burst', 'ug', 0, 1.1], ['nature/leaf-storm', 'ub', 120, 1.2]] },
    hunters_insight: { lead: 200, F: [[WISP + GRN, 'u', 't', -200, 200, .5, { arc: .5 }]], L: [['derived/watch', 'tb', 0, .9, { for: 900 }], [RING + GRN, 'tg', 60, 1.5, U], ['ui/treasure-glint', 'th', 80, .7]] },
    // ---- Warlord, Beastlord, Ascetic ----
    hold_order: { lead: 220, L: [['wind/sonic-boom' + GOLD, 'ub', -220, .45, { dx: .8 }], ['impacts/block-guard', 'tb', 0, 1], [DOME + GOLD, 'tg', 60, .66, { for: 900 }]] },
    strike_order: { lead: 220, L: [['wind/sonic-boom' + ORG, 'ub', -220, .45, { dx: .8 }], ['impacts/parry' + ORG, 'tb', 0, .6], ['derived/bk_wavy_purple' + ORG, 'tg', 0, .74, { for: 900, under: 1 }]] },
    rally_cry: { lead: 160, gap: 60, sh: [3, -100], L: [['wind/sonic-boom' + GOLD, 'ub', -160, .6, { dx: .8 }], [SUN, 'ug', -120, 1.3, U], ['ui/heal-plus', 'tb', 0, .8], [AURA + GOLD, 'tg', 40, .8]] },
    hunt_order: { L: [['wind/sonic-boom' + ORG, 'ub', 0, .45, { dx: .7 }], ['melee/shadow-claw' + TEAL, 'ub', 120, .9, { dx: .8 }], [DUST, 'ug', 160, .9]] },
    guard_order: { L: [['nature/leaf-storm' + TEAL, 'ub', 0, .9], ['wind/sonic-boom' + TEAL, 'ub', 0, .4, { dx: .7 }], [DOME + TEAL, 'ug', 200, .7, { for: 900 }]] },
    flank_order: { L: [['wind/sonic-boom' + VIO, 'ub', 0, .45, { dx: .7 }], ['shadow/shadow-step' + TEAL, 'ub', 120, .6, { dx: .8, dy: .2 }]] },
    spirit_ward: { F: [[WISP + TEAL, 'u', 'l', 80, 340, .5, { arc: .5 }]], L: [['holy/regen-aura' + TEAL, 'ug', 0, .9], ['ambient/magic-motes:spirit', 'ub', 60, .7, { for: 900 }], ['holy/regen-aura' + TEAL, 'lg', 400, .9]] },
    // ---- Assassin, Alchemist ----
    sign_contract: { shot: { k: 'derived/hand_knife', s: 1, spin: -40 }, L: [[SPARK, 'tb', -80, .6], [SIGIL + RED, 'tb', 0, .7], ['status/target-mark' + RED, 'tb', 160, .6, { for: 900 }]] },
    mark_prey: { shot: { k: 'missile', s: .8 }, L: [[SPARK, 'tb', -80, .6], ['status/target-mark' + RED, 'tb', 0, .65, { for: 1000 }]] },
    pred_mark: { shot: { k: 'missile' + ORG, s: .8 }, L: [['melee/shadow-claw' + ORG, 'tb', -60, .9], ['derived/quarry', 'th', 80, .9, { for: 900 }], ['status/target-mark' + ORG, 'tb', 0, .6, { for: 900 }]] },
    poisoned_cup: { shot: { k: 'projectiles/acid-glob-flight', s: .5, arc: 1.1 }, L: [['nature/spore-burst' + GRN, 'tb', -140, .8], ['ambient/magic-motes:venom', 'tb', 0, .7, { for: 900 }], ['derived/sickened', 'tg', 160, 1, { for: 900 }]] },
    mix_bloom: { L: [['nature/sprout-burst', 'ug', 0, .7], ['ambient/magic-motes:venom', 'ub', 0, .6, { dx: .4, for: 600 }]] },
    mix_salt: { L: [['impacts/hit-spark:frost', 'ub', 0, .7, { dx: .4 }], ['smoke/dust-puff' + WHT, 'ub', 0, .6, { dx: .4 }]] },
    mix_ember: { L: [['fire/fire-cast', 'ub', 0, .7, { dx: .4, dy: -.2 }], ['derived/ember_motes', 'ub', 60, .7, { dx: .4 }]] },
    mix_quicksilver: { L: [['ui/treasure-glint', 'ub', 0, .9, { dx: .4 }], ['wind/air-burst' + STEEL, 'ub', 0, .4, { dx: .4 }]] },
    mix_nightshade: { L: [['nature/spore-burst' + VIO, 'ub', 0, .6, { dx: .4 }], ['smoke/steam-vent' + VIO, 'ub', 60, .5, { dx: .4 }]] },
    quick_vial: { L: [['smoke/steam-vent', 'ub', 0, .45, { dx: .4 }], ['ui/treasure-glint', 'ub', 0, .7, { dx: .4 }]] },
    brew: more([['arcane/shield-shatter' + WHT, 'ab', 0, .45], ['smoke/steam-vent', 'ag', 60, .6]]), // any flask breaking: not a skill
    concentrate: { L: [['smoke/steam-vent' + GOLD, 'ub', 0, .6, { dx: .45 }], ['derived/bk_electric_ring' + GOLD, 'ub', 80, .7, { for: 700 }], ['ui/star-burst-pickup', 'ub', 300, .8, { dx: .4 }]] },
    lingering_fumes: { L: [['smoke/steam-vent' + GRN, 'ub', 0, .7, { dx: .45 }], ['nature/poison-cloud', 'ug', 80, .5]] },
    double_batch: { L: [['smoke/steam-vent' + ORG, 'ub', 0, .55, { dx: .45 }], ['smoke/steam-vent' + ORG, 'ub', 120, .55, { dx: -.45 }], [RING + ORG, 'ug', 160, .8, U]] },
    revival_salts: { L: [['smoke/dust-puff' + WHT, 'ab', 0, .7], ['holy/purify', 'ag', 60, .7], ['ui/heart-pickup', 'ah', 300, 1]] },
    // ---- Outrider, Witch-hunter, Crier, Reckoner, Carter ----
    or_ride_back: { dash: 1, L: [[DUST, 'og', 0, 1], [DUST, 'mg', -60, 1], [LAND, 'ag', 0, .8], ['impacts/block-guard', 'ab', 60, .9]] },
    or_running_fire: { L: [[DUST, 'ug', 0, .9], ['status/haste' + ORG, 'ug', 0, .9], ['wind/wind-gust', 'ub', 60, .7]] },
    or_last_rider: { L: [['wind/wind-gust' + ORG, 'ub', 0, .9], ['derived/bk_wavy_purple' + ORG, 'ug', 60, .85, { for: 900, under: 1 }], ['ui/level-up' + GOLD, 'ug', 80, .6]] },
    wh_break_word: { L: [[SIGIL + TEAL, 'ub', 0, .8], ['status/silenced' + TEAL, 'uh', 80, .9, { for: 800 }], [RING + TEAL, 'ug', 60, 1.3, U]] },
    wh_unbent_faith: { L: [['fire/incinerate' + TEAL, 'ug', 0, .9], [DOME + TEAL, 'ug', 80, .62, { for: 1000 }]] },
    wh_null_ground: { lead: 200, gap: 60, L: [['scifi/emp-pulse' + TEAL, 'ag', -200, .75], [DOME + TEAL, 'ag', 0, 1.1, { dy: .16, for: 900 }], ['status/silenced' + TEAL, 'th', 60, .8, { for: 800 }]] },
    cr_kings_peace: law(GOLD, [['holy/sanctuary' + GOLD, 'ug', 260, .8, U]]),
    cr_stand_answer: law(RED, [['derived/taunt', 'uh', 200, .9, { for: 800 }]]),
    cr_curfew: law(BLU, [['status/slowed', 'ug', 200, 1, { for: 900 }]]),
    cr_kings_writ: law(VIO, [['derived/orders', 'uh', 200, 1, { for: 900 }], [SIGIL + GOLD, 'ub', 160, .7]]),
    cr_hue_cry: { lead: 160, gap: 60, L: [['wind/sonic-boom' + ORG, 'ub', -160, .6, { dx: .8 }], [RING + ORG, 'ug', -120, 1.2, U], ['status/haste', 'tg', 0, .85]] },
    cr_writ_pardon: { lead: 200, F: [['ui/gem-pickup' + GOLD, 'u', 't', -200, 220, .8, { arc: .8 }]], L: [['holy/purify', 'tg', 0, .75], ['derived/orders', 'th', 120, .9, { for: 800 }]] },
    rk_short_loan: { lead: 280, F: [['ui/coin-pickup', 'u', 't', -280, 300, .7, { n: 3, gap: 80, arc: 1.4 }]], L: [['ui/coin-pickup', 'tb', 0, 1.2], ['ui/coin-pickup', 'tb', 130, 1.2, { dx: .2 }], [AURA + GOLD, 'tg', 100, .9]] },
    rk_compound: { lead: 240, L: [[SIGIL + GOLD, 'tb', -240, .65], ['ui/coin-pickup', 'tb', 0, 1.3, { dx: -.25 }], ['ui/coin-pickup', 'tb', 110, 1.5, { dx: .25 }], ['ui/debuff-arrow', 'th', 120, .9]] },
    rk_forgive: { lead: 200, L: [[SIGIL + GOLD, 'tb', -200, .6], ['arcane/shield-shatter' + GOLD, 'tb', 0, .8], [AURA + GOLD, 'tg', 60, .85]] },
    ca_bring_cart: { L: [[DUST, 'ag', 0, 1.2], [LAND, 'ag', 0, 1], ['impacts/wood-splinter', 'ag', 40, .7]] },
    ca_hearth_kettle: { lead: 200, L: [['smoke/steam-vent', 'tb', -160, .8], ['ui/heart-pickup', 'tb', 0, 1], ['holy/regen-aura' + ORG, 'tg', 0, .9]] },
    ca_whip_up: { dash: 1, sh: [4], L: [['melee/whip-crack', 'ob', -120, .7, { dy: -.4 }], [DUST, 'og', 0, 1.2], [DUST, 'mg', -60, 1.2], [LAND, 'ag', 0, 1]] },
    ca_runaway: { dash: 1, sh: [8], L: [['melee/whip-crack' + RED, 'ob', -120, .9, { dy: -.4 }], [DUST, 'og', 0, 1.4], ['fire/fire-dash' + BRN, 'mg', -120, .9], ['impacts/ground-slam', 'ag', 0, .9]] },
    ca_climb_aboard: { L: [[LAND, 'tg', 0, .6], ['status/haste', 'tg', 0, .8], ['impacts/wood-splinter', 'tg', 0, .5]] },
    ca_stores: { lead: 200, F: [['ui/gem-pickup' + GRN, 'u', 't', -200, 260, .8, { n: 2, gap: 80, arc: 1 }]], L: [['holy/purify', 'tg', 0, .7], [DOME + STEEL, 'tg', 80, .6, { for: 800 }]] },
    ca_brace: { sh: [3], L: [['impacts/ground-slam', 'tg', 0, .7, U], ['impacts/block-guard', 'tb', 0, 1], [DOME + BRN, 'tg', 80, .85, { for: 900 }]] },
    ca_lantern: { L: [['fire/fire-cast' + GOLD, 'uh', 0, .8, { dx: .4 }], [SUN, 'ug', 80, 1.4, U], ['ambient/rising-embers', 'ug', 60, .8, { for: 900 }]] },

    // ==== Phase 5: shots, siege, smoke and traps. 'missile' is whatever the weapon in hand fires ====
    stone_toss: { shot: { k: 'nature/rockfall', s: .01, arc: .8, ms: 160 }, F: [['derived/hand_keg' + STEEL, 'u', 't', -200, 200, .3, { arc: .8 }]], sh: [2], L: [['impacts/rock-shatter', 'tb', -60, .8], [SPARK, 'tb', -60, .6]] },
    expose: { shot: { k: 'missile', s: .8 }, sh: [2], L: [['arcane/shield-shatter' + STEEL, 'tb', -120, .7], [SPARK, 'tb', -80, .7], ['derived/exposed', 'tg', 80, .9, { for: 800 }]] },
    rapid_fire: { shot: { k: 'missile', s: .9 }, L: [[SPARK, 'tb', -80, .65], ['derived/bk_blood_impact', 'tb', 0, .5]] }, // played once for each shot
    arcing_shot: { shot: { k: 'missile', s: 1, arc: 2.7 }, sh: [3], L: [[CRIT + WHT, 'tb', -70, .4], ['projectiles/arrow-impact', 'tb', 0, .8, { rot: 50, skip: 180 }], [LAND, 'tg', 0, .6]] },
    ricochet: { shot: { k: 'missile', s: .9 }, gap: 120, L: [[CRIT + GOLD, 'tb', -70, .4], ['impacts/metal-clang', 'tb', -60, .8]] },
    parting_shot: { shot: { k: 'missile', s: .8 }, L: [[SPARK, 'tb', -80, .7], ['projectiles/arrow-impact', 'tb', 0, .8, { skip: 180 }], [DUST, 'ug', 60, .8, { flip: 1 }]] },
    volley: { lead: 420, gap: 70, sh: [3], F: [['projectiles/arrow-flight', 's', 't', -200, 200, .8, { n: 3, gap: 90 }]], L: rainOf(5, [[LAND, 'tg', 0, .6], [SPARK, 'tb', -60, .7]]) },
    covering_fire: { lead: 260, gap: 70, F: [['projectiles/arrow-flight', 'u', 't', -260, 260, .9, { n: 2, gap: 110 }]], L: [['projectiles/arrow-impact', 'wg', 0, .5, { rot: 70, skip: 180 }], [SPARK, 'tb', -80, .7], ['smoke/dust-puff', 'wg', 60, .5]] },
    rain_mark: { lead: 200, L: [['arcane/magic-circle:frost', 'ag', -200, .95, { for: 700, rng: [5, 8], under: 1 }], ['projectiles/arrow-impact', 'wg', 0, .5, { rot: 70, skip: 180 }]] },
    arrow_storm: { lead: 480, gap: 60, sh: [4], F: [['projectiles/arrow-flight', 's', 't', -220, 200, .8, { n: 4, gap: 110 }]], L: rainOf(9, [[LAND, 'tg', 0, .7], [SPARK, 'tb', -60, .7], ['derived/bk_blood_impact', 'tb', 120, .5]]) },
    pincushion: { shot: { k: 'missile', s: .9 }, sh: [3], L: [['derived/bk_blood_impact', 'tb', 0, .76], ['projectiles/arrow-impact', 'tb', 0, 1, { skip: 180 }], ['projectiles/arrow-impact', 'tb', 60, .8, { dy: -.45, skip: 180 }], ['projectiles/arrow-impact', 'tb', 120, .8, { dy: .4, skip: 180 }]] },
    disrupting_round: { shot: { k: 'missile', s: .9, per: 30 }, sh: [5], L: [['impacts/metal-clang', 'tb', -60, 1.2], ['arcane/shield-shatter' + VIO, 'tb', -100, .7], ['lightning/static-burst' + STEEL, 'tb', -90, .45]] },
    pierce_shot: { line: { k: 'derived/bolt_flight' + GOLD, s: 1.1, ms: 60, over: 1 }, sh: [3], L: [['scifi/muzzle-flash', 'ub', -40, .6, { dx: .7 }], [CRIT + WHT, 'tb', -40, .42], [SPARK, 'tb', -20, .7]] },
    warning_shot: { shot: { k: 'missile', s: .9, to: 'g' }, L: [['projectiles/arrow-impact', 'tg', 0, .7, { rot: 60, skip: 180 }], ['smoke/dust-puff', 'tg', 0, .8], ['derived/fear', 'th', 120, .9, { for: 900 }]] },
    exit_wound: { shot: { k: 'missile' + RED, s: 1, per: 25 }, gap: 90, sh: [4], L: [['scifi/railgun-shot' + RED, 'tb', -40, .5, { dx: .3 }], ['derived/bk_impact_white', 'tb', -20, .8], [BLOOD, 'tb', -60, .5, { dx: .3 }]] },
    explosive: { shot: { k: 'missile' + ORG, s: .9 }, gap: 60, sh: [7], L: [['explosions/big-explosion', 'ag', 0, .72, { skip: 70 }], [RING + ORG, 'ag', 40, .9, U], ['fire/ground-flames', 'tg', 260, .6, { for: 800 }]] },
    silencing_bolt: { shot: { k: 'missile' + VIO, s: .9 }, L: [[SIGIL + VIO, 'tb', -60, .7], [CRIT + VIO, 'tb', -70, .42], ['status/silenced', 'th', 160, .9, { dy: .21, for: 900 }]] },
    weak_point: { lead: 200, L: [['status/target-mark' + GOLD, 'tb', -200, .9, { for: 200 }], ['status/target-mark' + GOLD, 'tb', 0, .45, { for: 800 }], ['ui/treasure-glint', 'tb', 0, .9, { for: 500 }], ['derived/exposed', 'tg', 100, .9, { for: 800 }]] },
    headshot: { shot: { k: 'missile' + WHT, s: 1, per: 18 }, sh: [6], L: [['scifi/muzzle-flash', 'ub', -140, .5, { dx: .8 }], ['derived/bk_impact_white', 'tb', 0, .94, { dy: -.6 }], [CRIT + RED, 'tb', -70, .6, { dy: -.6 }], [BLOOD, 'tb', -120, .4, { dy: -.5 }]] },
    buckler_bolt: { shot: { k: 'missile', s: .9 }, sh: [3], L: [['scifi/muzzle-flash', 'ub', -180, .6, { dx: .85 }], [CRIT + STEEL, 'tb', -70, .4], ['projectiles/arrow-impact', 'tb', 0, .8, { skip: 180 }]] },
    breaching_shot: { line: { k: 'derived/bolt_flight' + ORG, s: 1.2, ms: 60, over: .6 }, sh: [6], L: [['scifi/muzzle-flash', 'ub', -40, .7, { dx: .8 }], ['arcane/shield-shatter' + BLU, 'tb', -120, 1.1], [CRIT + ORG, 'tb', -70, .55]] },
    point_blank: { lead: 100, sh: [7], L: [['scifi/shotgun-blast', 'ub', -80, 1, { dx: .8 }], ['derived/bk_impact_white', 'tb', 0, .94], [DUST, 'tg', 80, .9, { dx: .6 }]] },
    counter_battery: { shot: { k: 'missile' + ORG, s: 1 }, sh: [6], L: [['scifi/muzzle-flash', 'ub', -160, .7, { dx: .8 }], ['explosions/small-explosion', 'tb', -60, 1], ['arcane/shield-shatter' + VIO, 'tb', -60, .9]] },
    bombardment: { shot: { k: 'derived/hand_keg' + INK, s: .55, arc: 2.5, spin: 40, to: 'g' }, gap: 60, sh: [9], L: [['scifi/muzzle-flash', 'ub', -500, .8, { dx: .8, dy: -.16 }], ['explosions/cluster-bomb', 'ag', 0, .82, { skip: 70 }], [RING + ORG, 'ag', 40, 1.1, U]] },
    sapper_shell: { shot: { k: 'derived/bolt_flight' + ORG, s: 1.2, arc: .6, to: 'g' }, gap: 80, sh: [7], L: [['impacts/crater-impact', 'ag', -70, .9, U], ['explosions/big-explosion', 'ag', 0, .65, { skip: 70 }], ['arcane/shield-shatter' + STEEL, 'tb', 0, .7]] },
    harpoon: { shot: { k: 'derived/javelin_flight', s: 1 }, sh: [3], F: [['wind/vacuum-pull' + STEEL, 't', 'u', 40, 260, .4]], L: [['impacts/metal-clang', 'tb', -60, 1], [BLOOD, 'tb', -120, .34], [DUST, 'tg', 100, 1, { flip: 1 }]] },
    smoke_pot: { shot: { k: 'derived/hand_keg' + INK, s: .4, arc: 1.9, spin: 60, to: 'g' }, L: [['smoke/smoke-bomb', 'ag', 0, 1.1], ['smoke/smoke-screen', 'ag', 40, .9, { dy: .32, rng: [2, 14] }]] },
    null_arrow: { shot: { k: 'missile' + VIO, s: .9, arc: 1.1, to: 'g' }, L: [['scifi/emp-pulse' + VIO, 'ag', -60, .75], ['arcane/dispel' + VIO, 'ab', -60, 1], [DOME + VIO, 'ag', 60, 1.25, { dy: .16, for: 900 }]] },
    // the traps: laid by hand, and what each does when it is sprung (sprung_<id>, through FX.spring)
    bear_trap: { L: [['nature/leaf-storm' + BRN, 'ag', 0, .5], ['impacts/metal-clang', 'ag', 40, .6]] },
    caltrops: { L: [[SPARK, 'wg', 0, .5], ['impacts/metal-clang', 'wg', 40, .5]] },
    explosive_trap: { L: [['smoke/dust-puff', 'ag', 0, .6], [SPARK + ORG, 'ag', 60, .4]] },
    oil_trap: { L: [['projectiles/acid-glob-impact' + INK, 'ag', 0, .5], ['smoke/dust-puff', 'ag', 0, .5]] },
    sprung_bear_trap: { sh: [4], L: [['melee/shadow-claw' + STEEL, 'ag', 0, 1, { dy: -.43 }], ['impacts/metal-clang', 'ag', 40, 1.2, { dy: -.37 }], [BLOOD, 'ag', 40, .3, { dy: -.53 }]] },
    sprung_explosive_trap: { sh: [7], L: [['explosions/big-explosion', 'ag', 0, .75, { skip: 70 }], [RING + ORG, 'ag', 0, 1, U]] },
    sprung_oil_trap: { sh: [2], L: [['projectiles/acid-glob-impact' + INK, 'ag', 0, 1.1], ['nature/mud-splash' + INK, 'ag', 0, 1]] },
    // ---- comrades' shots ----
    or_fast_draw: { shot: { k: 'missile', s: .9, ms: 60, per: 28 }, L: [[SPARK, 'tb', -80, .8], [CRIT + WHT, 'tb', -60, .35]] },
    or_parting_shot: { shot: { k: 'missile', s: .8 }, L: [[SPARK, 'tb', -80, .7], [DUST, 'ug', 60, 1, { flip: 1 }]] },
    or_scatter_shot: { lead: 180, gap: 60, sh: [4], F: [['projectiles/arrow-flight', 'u', 'a', -180, 200, .7, { n: 3, gap: 40 }], ['projectiles/arrow-flight', 'u', 't', -180, 220, .8]], L: [[SPARK, 'tb', -80, .7], ['projectiles/arrow-impact', 'tb', 0, .7, { skip: 180 }]] },
    or_pin_down: { shot: { k: 'missile', s: .9, to: 'g' }, sh: [2], L: [['projectiles/arrow-impact', 'tg', 0, .9, { rot: 50, skip: 180 }], ['derived/pin', 'tg', 60, 1, { for: 900 }], ['smoke/dust-puff', 'tg', 0, .6]] },
    or_banner_falls: { gap: 70, lead: 220, sh: [3], F: [['projectiles/arrow-flight' + ORG, 'u', 't', -220, 220, .9]], L: [[CRIT + ORG, 'tb', -70, .4], [SPARK, 'tb', -80, .7]] },
    wh_seize_breath: { lead: 220, F: [[WISP + TEAL, 't', 'u', 60, 340, .6, { n: 2, gap: 100, arc: .5 }]], L: [['wind/vacuum-pull' + TEAL, 'tb', -220, .7], ['status/silenced' + TEAL, 'th', 160, .8, { dy: .21, for: 800 }], ['ui/mana-pickup', 'ub', 400, .45]] },
    wh_chain_caster: { shot: { k: 'derived/thorn_lash' + STEEL, s: .8 }, sh: [3], L: [['impacts/metal-clang', 'tb', -60, 1.1], ['derived/pin' + TEAL, 'tg', 60, 1, { for: 900 }], ['fire/incinerate' + TEAL, 'tg', 0, .6]] },
    rk_call_in: { lead: 200, sh: [3], F: [['ui/coin-pickup', 't', 'u', 60, 340, .7, { n: 3, gap: 80, arc: .9 }]], L: [[SIGIL + GOLD, 'tb', -200, .65], [CRIT + GOLD, 'tb', -70, .45], ['ui/coin-pickup', 'tb', 0, 1.3]] },
    rk_foreclose: { lead: 300, gap: 90, sh: [5], F: [['ui/coin-pickup', 't', 'u', 120, 380, .7, { n: 3, gap: 90, arc: 1.1 }]], L: [[SUN, 'ug', -160, 1.6, U], [SIGIL + GOLD, 'tb', -300, .65], [CRIT + GOLD, 'tb', -70, .45], ['ui/coin-pickup', 'tb', 0, 1.4, { dy: -.27 }]] },

    // ==== Phase 6: the spells keep their own art; these layers go on top of it (add), timed round its landing ====
    // ---- Acolyte, Cleric ----
    spirit_spark: more([[SPARK + ':spirit', 'tb', -60, .7]], { F: [[WISP + BLU, 't', 'u', 100, 320, .4, { arc: .6 }]] }),
    salve: more([['nature/leaf-storm', 'tb', 0, .6], ['ui/heal-plus', 'tb', 120, .7]]),
    ward_light: more([['holy/regen-aura', 'tg', 40, .8], ['ambient/magic-motes:solar', 'tb', 60, .6, { for: 700 }]]),
    chant: more([['derived/clarity_glow', 'tg', 60, .8], ['ui/mana-pickup', 'tb', 120, .35]]),
    radiant_bolt: more([[CRIT + GOLD, 'tb', -60, .4], ['holy/holy-nova', 'tb', -60, .5]]),
    soothing_circle: more([[SUN, 'ug', 0, 1.3, U], ['holy/regen-aura', 'tg', 120, .75]]),
    vigil: more([['holy/halo-crown', 'th', 60, .8, { for: 900 }], ['derived/watch', 'tb', 120, .7, { for: 700 }]]),
    mend: more([['ui/heal-plus', 'tb', 120, .8], ['ambient/magic-motes:solar', 'tb', 40, .7, { for: 700 }]]),
    heal: more([['holy/holy-heal', 'tg', 0, 1], [SUN, 'tg', 320, .7, U], ['holy/regen-aura', 'tg', 380, .95]]),
    radiant_surge: more([['holy/holy-heal', 'tg', 0, .85], ['ui/heal-plus', 'tb', 200, .9]]),
    smite: more([['holy/holy-nova', 'tb', -40, .6], [CRIT + GOLD, 'tb', -60, .5], [SUN, 'tg', 40, .7, U]], { sh: [4] }),
    holy_nova: more([['holy/divine-beam', 'ug', -160, .7], [SUN, 'ug', 0, 1.6, U], [CRIT + GOLD, 'tb', 0, .4]], { sh: [6] }),
    rise_again: more([['holy/angel-feathers', 'ab', 260, 1, { dy: -.5 }], [SUN, 'ag', 160, .8, U]]),
    circle_mending: more([[SUN, 'ug', 0, 1.5, U], ['ui/heal-plus', 'tb', 120, .8], ['holy/regen-aura', 'tg', 60, .8]]),
    hallow: more([['holy/holy-smite', 'ag', 0, .6], [SUN, 'ag', 80, 1.2, U]]),
    martyrs_prayer: more([['holy/angel-feathers', 'tb', 60, .9, { dy: -.4 }], ['holy/halo-crown', 'th', 100, .8, { for: 1000 }]]),
    // ---- Apprentice, Wizard ----
    spark: more([['lightning/static-burst', 'tb', -60, .35], [SPARK, 'tb', -60, .6]]),
    ember: more([['fire/fireball-impact', 'tb', -60, .5], ['derived/ember_motes', 'tb', 60, .8]]),
    chill: more([['ice/ice-shatter', 'tb', -40, .5], [SPARK + ':frost', 'tb', -60, .7]]),
    quick_cast: more([[RING + VIO, 'ug', 0, .7, U], ['status/haste' + VIO, 'ug', 60, .8]]),
    frost_nova: more([['ice/ice-spike', 'tg', 0, .5], ['derived/frostbite', 'tb', 120, .8, { for: 700 }]], { sh: [3] }),
    flash_step: more([[RING + VIO, 'ug', 0, .7, U], ['arcane/dispel', 'ub', 0, .6]]),
    wild_spark: { shot: { k: 'arcane/arcane-orb-projectile', s: .8 }, sh: [3], L: [['fire/fireball-impact', 'tb', -60, .5, { dx: -.3 }], ['ice/ice-shatter', 'tb', 20, .5, { dx: .3 }], ['lightning/static-burst', 'tb', 100, .4, { dy: -.2 }]] },
    fire: more([['explosions/fire-nova', 'tb', -40, .5], ['fire/ground-flames', 'tg', 160, .55, { for: 700 }]], { sh: [4] }),
    ice_blast: more([['explosions/frost-explosion', 'tg', 0, .6], ['ice/freeze-encase', 'tg', 40, .7]], { sh: [4] }),
    bolt: more([['lightning/static-burst', 'tb', -60, .5], [CRIT + YEL, 'tb', -50, .4], ['lightning/thunderclap', 'tg', 0, .5]], { sh: [5] }),
    gravity_well: more([['wind/vacuum-pull' + VIO, 'ab', -200, 1], ['explosions/arcane-burst', 'tb', 60, .7]], { sh: [5] }),
    widen: more([['wind/air-burst' + VIO, 'ug', 0, .7], ['ambient/magic-motes:frost' + VIO, 'ub', 60, .7, { for: 600 }]]),
    reach: more([['wind/sonic-boom' + BLU, 'ub', 0, .45, { dx: .7 }], ['ui/treasure-glint', 'ub', 100, .7, { dx: .5 }]]),
    twin: more([[RING + VIO, 'ug', 0, .7, U], [RING + BLU, 'ug', 140, .9, U]]),
    arcane_ward: more([['ui/mana-pickup', 'ub', 160, .50], ['wind/vacuum-pull' + BLU, 'ub', 0, .5]]),
    // ---- Rune Guard ----
    rune_strike: { lead: 180, sh: [5], L: [['arcane/dispel', 'tb', -100, .7], [ARC + VIO, 'tb', -120, .65, { dx: -.27 }], ['derived/ward_burst', 'tb', -20, .8], [CRIT + VIO, 'tb', -60, .5]] },
    fire_rune: rune(ORG, [['derived/ember_motes', 'ub', 100, .9]]), frost_rune: rune(ICE, [['ice/ice-shatter', 'ub', 100, .4]]), storm_rune: rune(YEL, [['lightning/static-burst', 'ub', 100, .35]]), ward_rune: rune(VIO, [['derived/shield', 'ub', 100, .8]]),
    retrace: rune(VIO, [['arcane/dispel', 'ub', 60, .8]]),
    challenge_glyph: more([[RING + RED, 'ug', 0, 1.3, U], ['wind/sonic-boom' + RED, 'ub', 0, .5, { dx: .7 }]], { sh: [2] }),
    undertow: more([['wind/vacuum-pull' + VIO, 'ub', 0, 1]], { sh: [3] }),
    grounding: more([['impacts/ground-slam', 'ug', 0, .5, U], ['lightning/static-burst' + VIO, 'ub', 80, .4]]),
    draw_out: more([['derived/harvest_motes', 'ub', 160, .7]], { F: [[WISP + VIO, 't', 'u', 40, 280, .5, { n: 2, gap: 80, arc: .5 }]] }),
    // ---- Druid, Warden, Shaman, Ranger, Beastlord ----
    rejuv: more([['nature/bloom-heal', 'tg', 40, .7], ['holy/regen-aura' + GRN, 'tg', 100, .8]]),
    wild_growth: more([['holy/regen-aura' + GRN, 'tg', 80, .85], [RING + GRN, 'ag', 0, 1.1, U]]),
    thorns: more([['nature/thorn-wall', 'tg', 60, .5], ['derived/thorns', 'tb', 200, .8, { for: 800 }]]),
    entangle: more([['nature/fissure', 'tg', -80, .6, U], ['derived/root', 'tg', 160, .9, { for: 800 }]], { sh: [3] }),
    bloom: more([[RING + GRN, 'ag', 0, 1.2, U], ['nature/leaf-storm', 'ab', 0, 1], ['ui/heal-plus', 'tb', 140, .8]]),
    overgrowth: more([['nature/thorn-wall', 'tg', 0, .7], ['nature/earth-spike', 'tg', 60, .5], ['nature/leaf-storm', 'ab', 0, 1.3]], { sh: [6], gap: 90 }),
    return_to_seed: more([['nature/bloom-heal', 'ag', 200, .9], [RING + GRN, 'ag', 100, .9, U]]),
    thorn_whip: more([[CRIT + GRN, 'tb', -40, .45], ['nature/leaf-storm', 'tb', 0, .5]], { sh: [3] }),
    rootbind: more([['nature/fissure', 'tg', -80, .6, U], ['nature/vine-snare', 'tg', 0, .7]], { sh: [3] }),
    barkskin: { L: [['nature/vine-snare', 'ug', 0, .95], ['status/petrified' + BRN, 'ug', 60, .85], ['nature/thorn-wall', 'ug', 160, .5, { dy: .21 }]] },
    briar_bloom: more([['nature/thorn-wall', 'wg', 60, .5], ['nature/leaf-storm', 'ab', 0, 1]], { sh: [3] }),
    lashing_vines: more([['derived/vine_lash', 'ag', 100, .8], ['smoke/dust-puff', 'ag', 0, .7]]),
    vine_lash: more([[CRIT + GRN, 'tb', -40, .4], ['wind/vacuum-pull' + GRN, 'tb', 60, .5], [DUST, 'tg', 100, .8, { flip: 1 }]]),
    strangling_briars: more([['nature/thorn-wall', 'ug', 60, .7], [RING + GRN, 'ug', 0, 1.5, U]], { sh: [3] }),
    spirit_mend: more([['ui/heal-plus', 'tb', 120, .7], ['ambient/magic-motes:spirit', 'tb', 40, .7, { for: 700 }]]),
    warding_chant: more([[DOME + TEAL, 'tg', 60, .6, { for: 700 }], [RING + TEAL, 'tg', 0, .7, U]]),
    ward_totem: totem(GOLD, [['nature/rockfall', 'ag', 0, .5], [DOME + GOLD, 'ag', 160, .7, { for: 700 }]]), flame_totem: totem(ORG, [['fire/fire-pillar', 'ag', 60, .5], ['derived/ember_motes', 'ab', 200, .9]]), tide_totem: totem(BLU, [['water/water-geyser', 'ag', 60, .7]]),
    chain_heal: more([['arcane/portal-summon:spirit', 'ag', 0, .6], ['ui/heal-plus', 'tb', 140, .7]], { gap: 90 }),
    earth_shock: more([['nature/earth-spike', 'tg', -60, .6], ['impacts/crater-impact', 'tg', 0, .7, U], ['impacts/rock-shatter', 'tb', 0, .8]], { sh: [6] }),
    call_back_spirit: more([['ambient/magic-motes:spirit', 'ab', 0, 1, { for: 900 }], [RING + TEAL, 'ag', 120, .9, U]]),
    cancel_magic: more([['arcane/shield-shatter' + VIO, 'tb', 0, .8], ['ui/debuff-arrow', 'th', 160, .8]]),
    call_of_flame: more([['explosions/big-explosion', 'ag', 0, .7, { skip: 70 }], [RING + ORG, 'ag', 40, 1.1, U], ['fire/incinerate', 'tg', 60, .7]], { sh: [8] }),
    hail_of_thorns: { lead: 360, gap: 70, sh: [3], F: [['projectiles/thorn-shot-flight', 's', 't', -200, 200, .8, { n: 3, gap: 90 }]], L: [['projectiles/thorn-shot-impact', 'wg', 0, .5, { rot: 70 }], ['nature/thorn-wall', 'wg', 60, .45], ['nature/spore-burst', 'ag', 40, .9]] },
    wildfire: more([['wind/tornado' + ORG, 'ug', 0, .5, { for: 500 }], ['explosions/fire-nova', 'ug', 60, .8], [RING + ORG, 'ug', 0, 1.8, U]], { sh: [5] }),
    call_warder: more([['nature/leaf-storm' + TEAL, 'ab', 60, 1.1], [RING + TEAL, 'ag', 160, 1, U]]),
    one_skin: more([['derived/jade_aura', 'ug', 60, .9], ['melee/shadow-claw' + TEAL, 'ub', 160, 1.1], [RING + TEAL, 'ug', 0, .9, U]], { sh: [3] }),
    howl: more([['wind/sonic-boom' + TEAL, 'ub', 0, .7, { dx: .8 }], [RING + TEAL, 'ug', 140, 1.5, U], ['derived/fear', 'tg', 120, .8]], { sh: [4] }),
    // ---- Necromancer, Shadowknight, Shadowmage ----
    drain: more([['shadow/shadow-tendrils', 'tg', -120, .7], ['holy/regen-aura' + GRN, 'ug', 260, .9]]),
    soul_rend: more([['shadow/soul-drain', 'tg', -40, .7], [CRIT + ':void', 'tb', -60, .5]], { sh: [3] }),
    curse: more([['shadow/shadow-tendrils', 'tg', -60, .9], ['derived/wither', 'tb', 260, .9, { for: 800 }]]),
    skel: more([['impacts/crater-impact', 'ag', 60, .7, U], [SIGIL, 'ag', 0, .7], ['shadow/shadow-tendrils', 'ag', 160, .8]], { sh: [3] }),
    corpse_burst: more([[BLOOD, 'ab', -40, .6], ['impacts/shockwave-ring' + RED, 'ag', 0, 1.2, U], ['nature/poison-cloud', 'ag', 120, .7]], { sh: [6] }),
    raise_archer: more([['derived/bone_spikes', 'ag', 40, .6], ['shadow/shadow-tendrils', 'ag', 160, .8]], { sh: [2] }),
    raise_golem: more([['derived/bone_spikes', 'ag', 0, .9], ['nature/rockfall', 'ag', 60, .8], [SIGIL, 'ag', 0, 1]], { sh: [8] }),
    dark_pact: more([[BLOOD, 'ub', 0, .32], [AURA + ':void', 'ug', 120, .9]]),
    claim_soul: more([[SIGIL + VIO, 'tb', 0, .8], ['shadow/doom-mark', 'th', 160, .8]]),
    dark_grip: more([['shadow/shadow-tendrils', 'tg', -60, .8], ['wind/vacuum-pull' + VIO, 'tb', 40, .5]], { sh: [3] }),
    call_wraith: more([['shadow/void-implosion', 'ab', 0, .7], ['shadow/shadow-tendrils', 'ag', 160, .9], [RING + VIO, 'ag', 100, .9, U]], { sh: [3] }),
    clinging_dark: more([['nature/poison-cloud', 'tg', 80, .5], ['derived/gloom', 'th', 200, .8, { for: 700 }]]),
    dread_gaze: more([['derived/fear', 'th', 60, 1, { for: 900 }], ['derived/watch' + RED, 'uh', -80, .8, { for: 500 }]]),
    harm_touch: more([['shadow/void-implosion', 'tb', -40, .9], ['shadow/shadow-spikes', 'tg', 0, .8, { dy: .16 }], [CRIT + ':void', 'tb', 0, .7]], { sh: [8] }),
    dread_aura: more([[RING + VIO, 'ug', 0, 1.5, U], ['derived/fear', 'th', 120, .8, { for: 700 }]], { sh: [3] }),
    dragging_dark: more([['shadow/shadow-tendrils', 'tg', 0, .7], [DUST + INK, 'tg', 60, .8, { flip: 1 }]], { sh: [3] }),
    chain_dread: { shot: { k: 'derived/thorn_lash' + INK, s: .8 }, sh: [3], L: [['impacts/metal-clang' + VIO, 'tb', -60, 1], ['shadow/shadow-tendrils', 'tg', -100, .8], ['derived/pin' + VIO, 'tg', 60, 1, { for: 900 }]] },
    open_rift: more([['shadow/void-implosion', 'ab', 0, .6], [RING + VIO, 'ag', 80, .8, U]]),
    blink_strike: { lead: 300, sh: [4], L: [['shadow/void-rift', 'ub', -240, .55, { for: 280 }], ['derived/void_slash', 'tb', -180, .8, { dx: -.27 }], [CRIT + ':void', 'tb', -60, .6]] },
    phase_cloak: more([['scifi/cloak-shimmer' + VIO, 'ug', 60, .9, { for: 700 }], ['shadow/shadow-burst', 'ub', 0, .4]]),
    umbral_ambush: { lead: 260, sh: [6], L: [['shadow/shadow-step', 'ub', -260, .6, { dy: .2 }], ['derived/void_slash', 'tb', -180, 1, { dx: -.27 }], [ARC + VIO, 'tb', -60, .7, { flip: 1 }], [CRIT + ':void', 'tb', -40, .7]] },
    rift_pulse: more([['shadow/void-implosion', 'ab', -40, .8], [RING + VIO, 'ag', 0, 1.2, U]], { sh: [5] }),
    umbral_snare: more([['shadow/shadow-burst', 'tb', -60, .4], ['derived/blind', 'th', 160, .9, { for: 800 }]]),
    void_lance: more([[CRIT + ':void', 'tb', -40, .55], ['shadow/shadow-burst', 'tb', -40, .45]], { sh: [6] }),
    // ---- Enchanter, Spellbow ----
    mind_spike: more([[CRIT + PINK, 'tb', -60, .42], ['status/confused' + PINK, 'th', 100, .8, { for: 600 }]]),
    flame_enchant: more([['fire/fire-tornado', 'tg', 0, .7, { for: 420 }], ['fire/incinerate', 'tb', 140, .6, { dx: .5 }]]),
    frost_enchant: more([['ice/ice-shatter', 'tb', 60, .5], ['ambient/magic-motes:frost', 'tb', 100, .8, { for: 800 }]]),
    storm_enchant: more([['lightning/lightning-strike', 'tg', 0, .6], ['lightning/static-burst', 'tb', 80, .4]]),
    clarity: more([['ui/mana-pickup', 'tb', 120, .50], ['wind/updraft' + BLU, 'tg', 60, .8, { for: 700 }]]),
    mind_fog: more([['smoke/smoke-screen' + PINK, 'ag', 0, .7], ['status/sleep', 'th', 200, .8, { for: 700 }]]),
    mass_enchant: more([[RING + VIO, 'ug', 0, 1.4, U], ['ui/star-burst-pickup' + VIO, 'tb', 80, .9], [AURA, 'tg', 100, .8]]),
    stasis: more([['arcane/shield-shatter' + PINK, 'tb', 140, .9], ['derived/pin' + PINK, 'tg', 100, 1, { for: 800 }]], { sh: [3] }),
    ember_shot: more([['fire/fireball-impact', 'tb', -40, .6], ['derived/ember_motes', 'tb', 60, .9]], { sh: [3] }),
    frost_shot: more([['ice/ice-shatter', 'tb', -20, .6], [SPARK + ':frost', 'tb', -60, .8]]),
    arc_shot: more([['lightning/static-burst', 'tb', -60, .45], [CRIT + YEL, 'tb', -60, .35]], { gap: 80 }),
    quicken: more([['status/haste', 'tg', 0, .9], ['ui/treasure-glint', 'th', 100, .7]]),
    flicker_shot: more([['fire/fireball-impact', 'tb', 0, .45, { dx: -.3 }], ['ice/ice-shatter', 'tb', 60, .45, { dx: .3 }], ['lightning/static-burst', 'tb', 120, .35]], { sh: [3] }),
    mesmerize: more([['derived/bk_electric_ring' + PINK, 'tb', 0, .9, { for: 700 }], ['ambient/magic-motes:solar' + PINK, 'tb', 60, .7, { for: 800 }]]),
    blink_back: more([[RING + VIO, 'ug', 0, .7, U], ['arcane/dispel', 'ub', 0, .6]]),
    prism_burst: more([['derived/bk_electric_ring' + PINK, 'ab', -60, 1.2, { for: 400 }], [RING + ':solar', 'ag', 0, 1.1, U], [RING + BLU, 'ag', 100, 1.5, U], ['ui/star-burst-pickup' + PINK, 'tb', 40, .9]], { sh: [5] }),
    // ---- Songweaver ----
    ballad: song(GRN, [['ui/heart-pickup', 'tb', 80, .8]]), anthem: song(GOLD, [['status/haste' + GOLD, 'tg', 60, .85]], { add: 0, lead: 160 }), war_drums: song(RED, [['impacts/ground-slam', 'ug', 0, .7, U]], { sh: [4] }),
    discord: more([['derived/lute_hit', 'ub', -100, .6, { dx: .5 }], [CRIT + PINK, 'tb', -40, .4], ['status/stun-stars', 'th', 120, .8, { for: 700 }]], { sh: [3] }),
    dirge: more([['derived/dirge_wave', 'ug', -160, .9], ['derived/wither', 'tb', 200, .8, { for: 700 }], [RING + VIO, 'ag', 0, 1.7, U]], { sh: [4] }),
    encore: more([[RING + GOLD, 'tg', 0, .7, U], ['ui/star-burst-pickup', 'tb', 60, 1]]),
    crescendo: more([['wind/sonic-boom' + GOLD, 'ub', -160, .8, { dx: .8 }], [SUN, 'ag', 0, 1.8, U], [CRIT + GOLD, 'tb', 0, .45]], { sh: [8] }),
    fickle_song: more([[RING + PINK, 'ag', 0, 1.5, U], ['ui/star-burst-pickup' + PINK, 'tb', 60, .8]]),
    siren_song: more([[RING + PINK, 'tg', 0, .9, U], ['status/charm-hearts', 'th', 40, 1.1, { dy: .27, for: 1000 }], ['ui/star-burst-pickup' + PINK, 'tb', 60, .8]], { add: 0, lead: 200, F: [[WISP + PINK, 'u', 't', -200, 200, .5, { n: 2, gap: 80, arc: .5 }]] }),
    // ---- Paladin, Inquisitor ----
    condemn: more([[SIGIL + GOLD, 'tb', 0, .6], ['derived/condemn', 'th', 160, .8, { for: 700 }]]),
    consecrate: more([['holy/holy-smite', 'ug', -60, .7], [SUN, 'ug', 0, 1.2, U], [CRIT + GOLD, 'tb', 0, .4]], { sh: [6] }),
    smite_evil: more([['holy/holy-nova', 'tb', -40, .6], [CRIT + GOLD, 'tb', -40, .6], [SUN, 'tg', 40, .8, U]], { sh: [6] }),
    judgement_day: more([['holy/holy-sword-fall', 'tg', -120, .8], ['holy/holy-nova', 'tb', 0, .6]], { sh: [8], gap: 90 }),
    aura_courage: more([[SUN, 'ug', 0, 1.4, U], ['holy/purify', 'tg', 40, .7]]),
    martyrs_return: more([['holy/angel-feathers', 'ab', 200, 1, { dy: -.5 }]], { F: [[WISP + GOLD, 'u', 'a', 0, 260, .7, { n: 3, gap: 80, arc: .6 }]] }),
    trial_combat: { lead: 200, sh: [3], L: [['holy/holy-smite', 'tg', -80, .6], ['impacts/parry' + GOLD, 'tb', 0, 1], ['derived/judged', 'th', 100, .9, { for: 900 }], [SUN, 'ug', -160, .8, U]] },
    laying_hands: more([['derived/lay_hands', 'tg', 0, 1], ['holy/holy-heal', 'tg', 60, 1], ['ui/heart-pickup', 'th', 300, 1.1]]),
    lash_penance: more([[CRIT + GOLD, 'tb', -40, .4]], { F: [[WISP + GOLD, 't', 'u', 100, 300, .4, { arc: .6 }]] }),
    absolve: more([['holy/purify', 'tg', 0, .8], ['holy/halo-crown', 'th', 160, .7]]),
    blood_offering: more([['ui/heart-pickup', 'tb', 140, 1]], { F: [[WISP + RED, 'u', 't', 0, 240, .5, { n: 3, gap: 70, arc: .5 }]] }),
    heretics_brand: more([['fire/incinerate' + GOLD, 'tb', -40, .6], ['derived/condemn', 'th', 200, .8, { for: 700 }]], { sh: [2] }),
    scourge: more([[ARC + GOLD, 'tb', -80, .5, { flip: 1 }], ['derived/exposed', 'tg', 120, .9, { for: 700 }]], { sh: [3] }),
    exorcism: more([['holy/holy-sword-fall', 'tg', -100, 1], ['holy/holy-nova', 'tb', 40, 1], ['holy/angel-feathers', 'tb', 190, 1, { dy: -.5 }]], { sh: [7] }),
    brand_penance: more([['fire/incinerate' + RED, 'tb', -20, .6], [SIGIL + RED, 'tb', 0, .7]]),
    cleansing_fire: more([['explosions/fire-nova' + GOLD, 'ag', 0, .9], [SUN, 'ag', 40, 1.3, U], ['holy/purify', 'tg', 120, .7]], { sh: [6] }),
    confess: { lead: 200, F: [[WISP + GOLD, 't', 'u', 60, 320, .5, { arc: .6 }]], L: [['holy/holy-smite', 'tg', -80, .6], ['arcane/shield-shatter' + GOLD, 'tb', 0, .8], ['derived/judged', 'th', 120, .8, { for: 800 }]] },
    reap_sow: { lead: 200, L: [[SIGIL + GOLD, 'tb', -200, .8], ['derived/shared_fate' + GOLD, 'tb', 0, .9], ['status/target-mark' + RED, 'tb', 60, .6, { for: 900 }]] },
    // ---- Stormcaller ----
    static_field: more([['lightning/static-burst', 'tb', 0, .45], [RING + BLU, 'ag', 0, 1.3, U]], { sh: [4] }),
    bolt_rush: more([['lightning/static-burst', 'tb', 0, .5], [CRIT + YEL, 'tb', 0, .4], [LAND, 'ug', 0, .7]], { sh: [4] }),
    thunder_mend: more([['lightning/arc-discharge', 'tb', 0, .6], ['derived/static', 'tb', 120, .7, { for: 600 }]]),
    charged_ward: more([['lightning/thunderclap', 'tg', -40, .7], [CRIT + YEL, 'tb', -40, .5]], { sh: [6] }),
    squall: more([['wind/wind-gust' + BLU, 'tb', -120, 1], ['wind/tornado' + BLU, 'ag', 0, .5, { for: 500 }]], { sh: [4] }),
    lightning_rod: more([['impacts/ground-slam', 'ag', 0, .5], ['lightning/static-burst', 'ab', 160, .5]], { sh: [4] }),
    thunderstorm: more([['lightning/thunder-cloud', 'ag', 0, 1, { dy: -1.2 }], ['lightning/lightning-strike', 'ag', 160, .9]], { sh: [5, 160] }),
    tempest_surge: more([['lightning/lightning-strike', 'tg', -60, .9], ['lightning/static-burst', 'tb', 40, .5], [RING + YEL, 'ug', 0, 2, U]], { sh: [9], gap: 90 }),
    // ---- Ascetic's bonds; Zen Archer ----
    spirit_link: more([['ambient/magic-motes:spirit', 'ub', 0, .8, { for: 800 }], ['holy/regen-aura' + TEAL, 'tg', 100, .8]], { F: [[WISP + TEAL, 'u', 't', 0, 300, .5, { n: 2, gap: 120, arc: .5 }], [WISP + TEAL, 't', 'u', 0, 300, .5, { n: 2, gap: 120, arc: .5 }]] }),
    spirit_swap: more([['arcane/portal-summon:spirit', 'ug', 0, .7], [RING + TEAL, 'tg', 0, .7, U], [RING + TEAL, 'ug', 0, .7, U]]),
    shared_breath: more([['wind/updraft' + TEAL, 'tg', 40, .85, { for: 700 }]], { F: [[WISP + TEAL, 'u', 't', 0, 280, .5, { arc: .5 }]] }),
    spirit_veil: more([['smoke/smoke-screen' + TEAL, 'tg', 0, .45], ['ambient/magic-motes:spirit', 'tb', 80, .7, { for: 700 }]]),
    empty_vessel: more([['ambient/magic-motes:spirit', 'ub', 60, .9, { for: 900 }], [RING + TEAL, 'ug', 0, 1, U]]),
    featherfall: more([['holy/angel-feathers' + TEAL, 'tb', 0, .8], ['wind/updraft' + TEAL, 'tg', 60, .8, { for: 700 }]]),
  };
})();
