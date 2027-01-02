/* Incantations for charged spells (Project doc design/battle_vfx.md, phase D). Shown on the casting banner under the spell's
   name when the banner setting is "full". Three lines per charged spell (ct > 0); each cast picks one at random, never the
   one that spell used last. A charged spell missing here falls back to its element's placeholder line in fx.js.
   House style (design/writing_pass.md): plain words, short sentences, concrete, no named gods or new lore, nothing borrowed
   from other games, at most 60 characters. Any caster may speak a line, friend or foe, of any race. */
window.FX_INCANT = {
  boss_still: [ // Aldous himself, before the bowl has him
    'Hush. You need not be angry any more.',
    'Rest a moment. Only a moment.',
    'I am not your enemy. Be still.'
  ],
  boss_wave: [
    'It has to go somewhere. Let it take you.',
    'Do not hold on. It is only water.',
    'All the hurt in the world, and it runs downhill.'
  ],
  // the small, quick ones: a few words, said as the ground lights up
  boss_drops: ['Only water.', 'There, now.', 'Drink.', 'Hush.'],
  boss_spill: ['Let it run.', 'Mind your feet.', 'It will not hurt.', 'Here. Take some.'],
  boss_knife: ['Hold still.', 'Nearly done.', 'Just the one cut.', 'Do not look.'],
  boss_spikes: ['Lie down.', 'Rest here.', 'The ground is soft.', 'Stay a while.'],
  boss_spark: ['Look up!', 'Catch one!', 'Is it not pretty?', 'Smile!'],
  boss_lance: ['I see you!', 'You, there! Smile!', 'No hiding!', 'Let me look at you!'],
  boss_flare: [
    'Look here. Look at the light.',
    'You have been in the dark too long.',
    'There now. Is that not better?'
  ],
  // the pass (relic_uhl.js): never unkind, never loud
  boss_cold_knives: ['Too late.', 'Leave it.', 'Why get up?', 'Not long now.'],
  boss_long_shadow: ['Sit down.', 'Let go.', 'No hurry.', 'It is late.'],
  boss_cry: [
    'You have tried so hard. Look what came of it.',
    'It will be the same tomorrow. You know that.',
    'Go on, then. Tell me what it was all for.'
  ],
  boss_lie_down: [
    'You are hurt. You need not get up again.',
    'Hush. Nobody is waiting for you.',
    'That was the last of it. Shut your eyes.'
  ],
  boss_evening: [
    'There. That was the last of the light.',
    'It always ends. It may as well be now.',
    'No morning. I promise. No more mornings.'
  ],
  // the threshing yard (relic_vorumak.js)
  boss_flail: ['Get off!', 'Out of me yard!', 'Leave it be!', 'Mind your feet!'],
  boss_sweep: [
    'I\'ve fed every one of you!',
    'Nobody touches that door!',
    'I\'ve done this floor since I were ten!'
  ],
  boss_grab: ['GIVE.', 'MINE.', 'COME TO TABLE.', 'A LITTLE MORE.'],
  boss_blight: [
    'It won\'t stop. I can\'t make it stop.',
    'There\'s nowt left. There\'s nowt left in it.',
    'Just a bit more. Just that bit there.'
  ],
  boss_roots: [
    'THERE WAS A FIELD HERE. I REMEMBER IT.',
    'I WILL LEAVE THE STONES.',
    'NOTHING IS EVER ENOUGH. I HAVE TRIED EVERYTHING.'
  ],
  boss_gulp: [
    'OPEN WIDE. NO. THAT IS ME.',
    'YOU WILL NOT GO TO WASTE.',
    'ONLY A MOUTHFUL.'
  ],
  // Hollowcrest (relic_karnagh.js): Haldis herself, then what holds her, then the thing itself
  boss_hew: ['Stand, damn you!', 'Get back!', 'Off my wall!', 'Not one step!'],
  boss_order: [
    'You\'ll stand where you\'re put!',
    'Nobody moves till I say they move!',
    'Hold your ground, the lot of you!'
  ],
  boss_rime: ['Stay.', 'Be still.', 'Stand there.', 'No farther.'],
  boss_bar: [
    'The gate is shut. It stays shut.',
    'Nobody goes out. Nobody ever went out.',
    'You will stand here until you are bones.'
  ],
  boss_chain: ['COME BACK.', 'WHERE ARE YOU GOING?', 'CLOSER.', 'NOT SO FAR.'],
  boss_big_arm: [
    'RUN. YOU KNOW THAT YOU WANT TO.',
    'LISTEN TO YOUR LEGS.',
    'THEY ALL RUN. EVERY ONE.'
  ],
  boss_cold_roar: [
    'I HAVE NEVER LOST A WALL.',
    'KNEEL, AND IT WILL BE QUICK.',
    'I AM WHAT YOU RAN FROM.'
  ],
  boss_halo: [
    'Come closer! Closer! It is lovely in here!',
    'Everyone join hands! Everyone smile!',
    'Round and round, and never a shadow!'
  ],
  // Harrowmere: the light in the lamp is cheerful, and never stops (relic_iriel.js)
  boss_beams: [
    'Good morning! Good morning! Let me look at you!',
    'No corners. No shadows. Isn\'t that better?',
    'Up, up, everyone! The day is here to stay!'
  ],
  boss_dawn: [
    'Open your eyes! You will never have to close them!',
    'There is no evening. I have put it away for good.',
    'Look at me! Look, and be happy!'
  ],
  boss_weep: [
    'Oh, you poor darling. Come here. Smile for me.',
    'No tears! Not one! Come, let me hold you.',
    'You are hurt! Never mind it. Never mind anything!'
  ],
  // the boss of the Pilgrim's Well: what is in the bowl speaks kindly (his moves are staged like spells: fx_boss.js)
  boss_pour: [
    'There is enough for everyone. There was always enough.',
    'Drink. It will not hurt. Nothing will, after.',
    'Let it run over. Let it reach every one of them.'
  ],
  boss_mercy: [
    'Hush, now. This is the last of it.',
    'Be still. I have sat with so many of you.',
    'One cut, and no more sorrow.'
  ],
  boss_hurt: [
    'Give it to me. All that pain. Give it here.',
    'You have carried that so far. Let me.',
    'Come close. Show me where it hurts.'
  ],
  // holy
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
  return_to_seed: [
    'Give yourself to the ground. It will give you back.',
    'Down into the soil, and up again. Wake.',
    'The earth keeps nothing it can lend. Rise.'
  ],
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
  skel: [
    'Get up. Your bones still owe a fight.',
    'Rise, old soldier. One more march.',
    'The grave can wait. Stand.'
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
  // song
  dirge: [
    'Sing it slow and low. Let their arms grow heavy.',
    'A song for the dead. Listen, and tire.',
    'Mourn with me. Lay your weapons down.'
  ]
};
