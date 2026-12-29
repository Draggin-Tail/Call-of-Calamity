/* Layered skill effects (Project doc design/vfx_overhaul.md): window.FX_RECIPES, ability id -> what it plays. Read by recipe() in fx.js.
   A skill listed here plays its recipe instead of its element's or weapon's shared art. Visual only.

   Everything is timed round one moment, the hit (numbers, flinches and deaths wait for it). Times are ms at normal speed, places tile radii.
     lead      ms from the cast to the hit, for the wind-up and for sheets that build up before their peak (layers may start at -lead)
     shot      a projectile to the target; the hit is when it lands: { k key, s size, n how many, gap ms between them, ms + per x hexes = its flight,
               arc height, spin, to 'g' (lands on the ground), each 1 (one for every foe struck), at 'o' }
     line      an area line: { k, s, n, gap (radii between them), ms a hex, over (hexes flown past the end) }; each foe is hit as it passes
     L         layers: [key, where, start, size, { dx, dy, flip, rot, under, for, rng, skip }]
               where: who, then the height. t each one struck, u the caster, a the aimed hex, w every hex covered, o the other one (the unit or trap
               picked first, or where a charge began), m half way along a charge. b the body's middle, g the ground, h over the head.
               dx is forward (mirrored when the target is to the left). under: beneath the units. for: loop that long. rng: only those frames.
     F         small flights: [key, from, to, start, flight ms, size, { n, gap, arc }]; from and to are u, t, a, o, or s (the sky over the target)
     sh        [strength, ms after the hit]: the screen shakes
     gap       ms between one struck unit and the next. near: strike those within so many hexes instead (ally: 1 for your side, foe: 1 for theirs)
     rush      1: a charge; its blink is not drawn. hide: 1: the other side sees nothing. star: 1: Falling Star's own targets
   A key may end in a colour ('...#d7121e', darker '...#d7121e*.8'): see fx_sprites.js. Size 1 is the units' own pixel scale. */
(function () {
  const RED = '#d7121e', GOLD = '#fabe3c', VIO = '#873ce1', GRN = '#6ecd3c', STEEL = '#a5b9d2', TEAL = '#3cc8b4', ORG = '#ff8228', BLU = '#5096ff', PINK = '#f06eaa';
  const CRIT = 'impacts/crit-hit', BLOOD = 'impacts/blood-splat', RING = 'impacts/shockwave-ring', SUN = RING + ':solar', AURA = 'status/power-up-aura', DUST = 'smoke/dash-dust',
    LAND = 'smoke/landing-dust', WISP = 'projectiles/water-bolt-flight', SIGIL = 'shadow/hex-sigil', DOME = 'scifi/energy-shield', U = { under: 1 };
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
  };
})();
