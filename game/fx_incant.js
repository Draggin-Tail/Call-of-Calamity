/* Incantations for charged spells (Project doc design/battle_vfx.md, phase D). Shown on the casting banner under the spell's
   name when the banner setting is "full". One line per charged spell (ct > 0); a charged spell missing here falls back to its
   element's placeholder line in fx.js. House style (design/writing_pass.md): plain words, short sentences, concrete, no named
   gods or new lore, nothing borrowed from other games. Any caster may speak a line, friend or foe, of any race. */
window.FX_INCANT = {
  // holy
  judgment:      'Stand where the light can see you. Now be judged.',
  heal:          'Close, wound. Knit, bone. Breathe again.',
  holy_nova:     'Every shadow near me, burn away.',
  consecrate:    'This ground is holy. Get off it.',
  exorcism:      'Out of my people. Every curse, every hook.',
  // nature and poison
  entangle:      'Roots, take the ankles. Hold them fast.',
  overgrowth:    'Green things, wake hungry. Break the ground.',
  plague:        'Pass it hand to hand. Leave no one clean.',
  call_warder:   'Old friend of the wild, run with me.',
  // lightning
  bolt:          'One straight line of thunder. Down it, now.',
  tempest_surge: 'Every wind at once. Break on every side.',
  // fire
  meteor:        'Stone of the sky, come down burning.',
  // arcane
  blast:         'Gather it all. Hold it. Let it go.',
  mesmerize:     'Watch the arrow. Only the arrow. Be still.',
  gravity_well:  'Everything falls toward the middle. Fall.',
  // shadow
  blight:        'Sour the soil. Rot the root. Foul the well.',
  skel:          'Get up. Your bones still owe a fight.',
  raise_golem:   'Bone on bone, piled high. Stand and guard.',
  raise_archer:  'Up, archer. Your hands still know the string.',
  call_wraith:   'Come cold, come quick. There is someone to touch.',
  harm_touch:    'Every hurt in your blood, all at once.',
  void_lance:    'Open a straight road through the dark.',
  // mind
  stasis:        'Stop. Your next breath can wait.',
  confusion:     'Which way is home? Which hand is yours?',
  // song
  dirge:         'Sing it slow and low. Let their arms grow heavy.',
  charm_song:    'Listen close. You were always on my side.',
  grand_finale:  'Last verse, loudest chorus. Bring the house down.'
};
