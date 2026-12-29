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
   A key may end in a colour ('...#d7121e', darker '...#d7121e*.8'): see fx_sprites.js. Size 1 is the units' own pixel scale. */
(function () {
  const RED = '#d7121e', GOLD = '#fabe3c', VIO = '#873ce1', GRN = '#6ecd3c', STEEL = '#a5b9d2', TEAL = '#3cc8b4', ORG = '#ff8228', BLU = '#5096ff', PINK = '#f06eaa', WHT = '#ebebf5', JADE = '#46c878';
  const CRIT = 'impacts/crit-hit', BLOOD = 'impacts/blood-splat', RING = 'impacts/shockwave-ring', SUN = RING + ':solar', AURA = 'status/power-up-aura', DUST = 'smoke/dash-dust',
    LAND = 'smoke/landing-dust', WISP = 'projectiles/water-bolt-flight', SIGIL = 'shadow/hex-sigil', DOME = 'scifi/energy-shield', ARC = 'scifi/laser-sword-slash', SLASH = 'melee/quickdraw-slash', SPARK = 'impacts/hit-spark', U = { under: 1 };
  const charge = (col, L) => ({ rush: 1, lead: 200, sh: [5], L: [[DUST, 'og', -200, .8], ['fire/fire-dash' + col, 'mg', -200, .75, { dy: -.27 }]].concat(L) });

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
  };
})();
