/* Incantations for charged spells (Project doc design/battle_vfx.md, phase D). Shown on the casting banner under the spell's
   name when the banner setting is "full". Three lines per charged spell (ct > 0); each cast picks one at random, never the
   one that spell used last. A charged spell missing here falls back to its element's placeholder line in fx.js.
   House style (design/writing_pass.md): plain words, short sentences, concrete, no named gods or new lore, nothing borrowed
   from other games, at most 60 characters. Any caster may speak a line, friend or foe, of any race. */
window.FX_INCANT = {
  // holy
  judgment: [
    'Stand where the light can see you. Now be judged.',
    'Every wrong you did is written in light.',
    'The light has weighed you. You came up short.'
  ],
  heal: [
    'Close, wound. Knit, bone. Breathe again.',
    'Not today. Stay with us a while longer.',
    'Warmth to the cold places. Mend.'
  ],
  holy_nova: [
    'Every shadow near me, burn away.',
    'Let it out all at once. Let it shine.',
    'Stand close to me and burn.'
  ],
  consecrate: [
    'This ground is holy. Get off it.',
    'Here the light keeps house. Here you burn.',
    'Mark this ground. Nothing foul stands on it.'
  ],
  exorcism: [
    'Out of my people. Every curse, every hook.',
    'Let go of them. Every last claw.',
    'Whatever rides them, get down and get out.'
  ],
  // nature and poison
  entangle: [
    'Roots, take the ankles. Hold them fast.',
    'The ground remembers you. It will not let go.',
    'Bind them, vine and briar. Tight.'
  ],
  overgrowth: [
    'Green things, wake hungry. Break the ground.',
    'A hundred years of growing, all in one breath.',
    'Up through the stone. Take them down with you.'
  ],
  plague: [
    'Pass it hand to hand. Leave no one clean.',
    'One cough, then the next. Spread.',
    'Sickness of the old spirits, find new homes.'
  ],
  call_warder: [
    'Old friend of the wild, run with me.',
    'Warder, come out of the trees. We hunt.',
    'Swift one, to my side. Watch my back.'
  ],
  // lightning
  bolt: [
    'One straight line of thunder. Down it, now.',
    'Sky, pick a path and split it.',
    'From my hand to the far end. Strike.'
  ],
  tempest_surge: [
    'Every wind at once. Break on every side.',
    'Storm, I have held you long enough. Go.',
    'Thunder to the north, the south, everywhere.'
  ],
  // fire
  meteor: [
    'Stone of the sky, come down burning.',
    'Fall, star. Bring the fire with you.',
    'Look up. It is already too late.'
  ],
  // arcane
  blast: [
    'Gather it all. Hold it. Let it go.',
    'Every spark I have, in one straight line.',
    'Nothing held back. Nothing left. Now.'
  ],
  mesmerize: [
    'Watch the arrow. Only the arrow. Be still.',
    'Follow the shine. Forget the rest.',
    'Eyes on the point. Stop thinking.'
  ],
  gravity_well: [
    'Everything falls toward the middle. Fall.',
    'Heavier. Heavier. Come here.',
    'The ground here wants you. Let it have you.'
  ],
  // shadow
  blight: [
    'Sour the soil. Rot the root. Foul the well.',
    'Spoil it all. Let nothing grow here again.',
    'Black water, black leaf. Drink deep.'
  ],
  skel: [
    'Get up. Your bones still owe a fight.',
    'Rise, old soldier. One more march.',
    'The grave can wait. Stand.'
  ],
  raise_golem: [
    'Bone on bone, piled high. Stand and guard.',
    'Many dead, one body. Rise and hold.',
    'Build a wall of the fallen. Make it walk.'
  ],
  raise_archer: [
    'Up, archer. Your hands still know the string.',
    'Rise and nock. You never missed in life.',
    'Dead eyes, steady hands. Find a mark.'
  ],
  call_wraith: [
    'Come cold, come quick. There is someone to touch.',
    'Out of the long dark, hungry one.',
    'Wraith, here is warm blood. Go and take it.'
  ],
  harm_touch: [
    'Every hurt in your blood, all at once.',
    'Everything festering in you, wake up.',
    'One touch, and all of it comes due.'
  ],
  void_lance: [
    'Open a straight road through the dark.',
    'Nothing, sharpened to a point. Go.',
    'The dark between stars, in a single line.'
  ],
  // mind
  stasis: [
    'Stop. Your next breath can wait.',
    'Freeze in the moment. Stay there.',
    'Your body forgets how to move. Hold.'
  ],
  confusion: [
    'Which way is home? Which hand is yours?',
    'Forget your friends. Forget your feet.',
    'Every face is a stranger now.'
  ],
  // song
  dirge: [
    'Sing it slow and low. Let their arms grow heavy.',
    'A song for the dead. Listen, and tire.',
    'Mourn with me. Lay your weapons down.'
  ],
  charm_song: [
    'Listen close. You were always on my side.',
    'Hear my song and forget whose side you were on.',
    'Sweet words, soft tune. Fight for me now.'
  ],
  grand_finale: [
    'Last verse, loudest chorus. Bring the house down.',
    'Everyone on their feet for the final note.',
    'One more time, and this time, louder!'
  ]
};
