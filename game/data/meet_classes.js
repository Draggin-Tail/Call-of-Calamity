/* "Meet the ..." texts for the title menu's Meet the classes screen (shell.js, meetScreen).
   One entry per class a player can take: paragraphs in order, the last one is the closing question.
   House rules (user, 2026-12-26): no numbers, in digits or in words; what the class does and how it plays; name only a couple of key skills.
   Every class is shown with a man's and a woman's portrait, so the text says "you", never "he" or "she". Test: tmeet_classes. */
(function () {
  const M = {
    // ---- where everyone starts
    squire: [
      'Every legend starts with a borrowed sword. The Squire is a sturdy all-rounder who learns the trade of war where it is taught best: at the front.',
      'You can trade blows, brace behind a shield and lift the people beside you. Stand Fast lets you plant your feet and turn an attack back on whoever threw it, while Rally puts a spring in an ally\'s step when the line needs to move.',
      'Nothing about the Squire is fancy, and that is the point. You are hard to put down, useful in any company, and always close enough to help.',
      'Play the Squire if you like honest fighting, steady footing, and being the friend who steps in.',
      'Who will you stand beside?'],
    scout: [
      'By the time they see you, you have already moved. The Scout is a quick-footed skirmisher who wins by never being where the enemy expects.',
      'You slip out of reach without being struck and walk past traps that would catch anyone else. Pocket Sand leaves a foe blinking and stumbling, and Hit and Fade lets you strike, then spring away before the answer comes.',
      'You won\'t win standing fights, so don\'t get into them. Pick your moment, take your cut, and leave them swinging at air.',
      'Play the Scout if you like speed, dirty tricks, and choosing when the fight happens.',
      'Can they catch you?'],
    acolyte: [
      'A kind word and a steady hand can turn a battle. The Acolyte is a healer in training, and often the reason everyone walks home.',
      'Your Salve closes wounds, and does more for those who are hurt the most. Vigil watches over an ally and catches them when things turn grim. The people you heal move with fresh energy, so good care becomes good ground.',
      'You carry a little light for the enemy too, but your eyes belong on your friends. The art is in seeing who will need you next.',
      'Play the Acolyte if you like keeping a company together and saving the day quietly.',
      'Who needs you most?'],
    apprentice: [
      'Magic is easy. Controlling it is the hard part. The Apprentice is a young spellcaster with fire, frost and lightning at their fingertips, and not quite enough sense to be afraid of them.',
      'You throw quick, cheap spells that wear a foe down and leave them open to more of the same. Quick Cast squeezes another spell into your turn, and Flash Step whisks you out of the trouble you just caused.',
      'You are fragile, so distance is your armor. Hold a little back when you can, because a patient Apprentice recovers power by waiting.',
      'Play the Apprentice if you like elements, clever timing, and a bit of danger.',
      'What will you set alight?'],

    // ---- trained classes
    warrior: [
      'A good blade is only as good as the stance behind it. The Warrior is a front-line fighter who reads the battle and changes shape to meet it.',
      'Your stances are the heart of the class. Riposte turns attacks back on the attacker, Breaker cracks armor with every blow, and Vanguard sends you crashing in from farther away. Swapping at the right moment matters more than swinging hard.',
      'Break a foe\'s armor, keep the pressure on, then call for Execute. The weaker their guard has become, the harder it lands.',
      'Play the Warrior if you like being in the thick of it with an answer for whatever comes.',
      'Where will you make your stand?'],
    sentinel: [
      'Steel stops a sword. Runes stop everything else. The Rune Guard is an armored spellblade who wears fire, frost, storm and warding like a cloak.',
      'Each rune you draw protects you while you hold it, and the more you gather, the safer you are. Then comes the choice: keep the protection, or let it all go in a Rune Strike that bursts out of your weapon.',
      'Enemy mages will regret aiming at you, because their own magic can feed your runes.',
      'Play the Rune Guard if you like building up power, holding the line, and deciding exactly when to let go.',
      'How long can you hold it?'],
    bulwark: [
      'Some people hold a shield. You are the shield. The Bulwark is an immovable defender who decides where the enemy may walk, and where they may not.',
      'Hold the Line makes leaving your side a painful idea, and Phalanx Wall raises a barrier across the field with your allies safe behind it.',
      'You aren\'t just waiting to be hit, either. The more protection you carry, the heavier your blows fall, so every bit of defense becomes a threat.',
      'You won\'t chase anyone down. You won\'t need to. Play the Bulwark if you like owning the ground you stand on and keeping your friends behind you.',
      'Who dares to pass?'],
    rogue: [
      'Fair fights are for people with nothing better to do. The Rogue is a stealthy trickster who strikes from behind and is gone before the body lands.',
      'Vanish drops you out of sight and makes your next strike a cruel surprise. Before you strike, coat your blade: poison to waste them away, or something nastier to drain their magic or rattle their senses.',
      'Position is everything. Get behind a foe and you are deadly. Get caught in the open and you will wish you hadn\'t.',
      'Play the Rogue if you like patience, planning, and that perfect moment when nobody is looking.',
      'Did they check the shadows?'],
    monk: [
      'Every step leads to the next. The Monk is a martial artist who builds a rhythm of strikes and dodges, then ends it with something unforgettable.',
      'Your quick moves are openers, and mixing different ones builds Flow. When the moment comes, you pour all of it into a finisher. Force Palm ends an argument with a single foe, while Whirlwind Kick sends a whole crowd flying.',
      'The joy is in the sequence. Dash in, jab, slip a blow, then finish. The more varied your turn, the greater the payoff.',
      'Play the Monk if you like combos, constant motion, and landing the last hit with style.',
      'What does your perfect combo look like?'],
    berserker: [
      'Pain is a gift. Give it back. The Berserker is a wild fighter who gets more dangerous with every wound.',
      'You can\'t guard, and you won\'t want to. Every hit you take feeds your Rage. Reckless Stance throws caution away for sheer power, and Exsanguinate drinks back the blood you have spilled, just when you need it.',
      'You are always walking an edge. Too careful and your fury fades. Too bold and you fall. The best Berserkers live right between.',
      'Play the Berserker if you like big hits, bigger risks, and winning by the skin of your teeth.',
      'How much can you take?'],
    archer: [
      'The sky belongs to whoever has the most arrows. The Archer is a master of volume who rains down shots and decides where the enemy can safely walk.',
      'Your Quiver sets the tone each turn. Pick arrows that bleed, slow, disrupt or simply hit harder, and every shot you loose will carry them. When a crowd gathers, Arrow Storm darkens the whole field.',
      'You can lob shots over walls and hop away from anyone who gets close. Stay loose, stay back, and keep shooting.',
      'Play the Archer if you like flexibility, wide reach, and always having the right arrow ready.',
      'What\'s in your quiver?'],
    marksman: [
      'Breathe in. Hold. The Marksman is a patient sniper who makes a single shot matter more than a whole volley of careless ones.',
      'Stay still and use Steady Aim to stretch your reach and sharpen your eye. When everything lines up, Snipe lets you choose: the head to end it, the legs to pin them, or the hands to disarm them.',
      'Foes learn to fear the ground in front of you. Hold back some effort at the end of your turn, and whoever moves into view will meet a bolt.',
      'Play the Marksman if you like careful setup, long sightlines, and shots worth waiting for.',
      'Will you take the shot?'],
    tracker: [
      'The hunt was over before they knew it began. The Tracker is a trapper who picks a quarry and drives it exactly where it shouldn\'t go.',
      'Lay hidden jaws, oil and explosives, and set them close enough to set each other off. Then mark your Quarry, and everything you have prepared bites it harder.',
      'The real trick is Drive the Prey, a shot at the heels that sends your target stumbling into the surprise you left behind.',
      'Your best turns are planned well in advance. Play the Tracker if you like setting the board, baiting the enemy, and watching it all go off at once.',
      'Where will you lead them?'],
    cleric: [
      'When hope runs thin, faith picks up the weight. The Cleric is a devoted healer whose light shines brightest on those closest to death.',
      'Your prayers do more for the badly hurt, so a desperate moment is where you excel. Smite brings down holy light on a foe and earns you a free heal, which means fighting and mending go hand in hand.',
      'Even wasted healing blesses the ground beneath your allies. And if somebody falls, Rise Again calls them back to the fight.',
      'Play the Cleric if you like dramatic saves, calm under pressure, and being the reason nobody gives up.',
      'Who will you bring back?'],
    druid: [
      'Nature is patient, and so are you. The Druid is a healer who plants life early and lets it grow.',
      'You don\'t heal in bursts so much as in seasons. Rejuvenate keeps an ally mending turn after turn, and you can layer that growth across the whole company. When you need it all right now, Bloom brings every bit of it into flower.',
      'The wild has thorns too. Roots and vines hold your foes in place while your friends recover.',
      'Think ahead and the battle bends your way. Play the Druid if you like preparation, steady strength, and a well-timed harvest.',
      'What will you grow?'],
    shaman: [
      'The ancestors are listening. The Shaman is a spirit-speaker who plants totems across the battlefield and lets their power echo between them.',
      'Each totem has its own gift: shields for your allies, fire for your enemies, or fresh mana for those who need it. Set them close together and they link, carrying your healing and wards from friend to friend.',
      'When a totem has done its work, Break the Totem releases everything it has left in a single burst.',
      'You shape the ground your company fights on. Play the Shaman if you like building a stronghold, protecting others, and careful placement.',
      'Where will you plant your spirits?'],
    wizard: [
      'Anyone can cast a spell. You rewrite them. The Wizard is an elemental master who bends fire, ice and lightning into whatever shape the moment demands.',
      'You know a handful of powerful spells, and a set of arts that change how they work. Make the next bolt wider, send it farther, cast it again, or call it down from above so no wall can stop it.',
      'Start with Gravity Well to drag your foes into a heap, then choose how to ruin their day.',
      'You are fragile, and everybody will want you gone. Play the Wizard if you like creative combinations, big explosions, and outthinking the enemy.',
      'How will you bend the rules?'],
    necro: [
      'Death is not the end. It\'s a supply line. The Necromancer turns the fallen into weapons and lets nothing go to waste.',
      'Every body on the field is a choice. Raise it as a skeleton to fight for you, combine what remains into a hulking Bone Golem, or use Corpse Burst to turn it into a blast that catches everybody nearby.',
      'You draw strength when others die, and you can pay in your own blood when time runs short. The longer a battle drags on, the more it belongs to you.',
      'Play the Necromancer if you like minions, grim bargains, and fights that get better as they get worse.',
      'Who will rise for you?'],
    enchanter: [
      'Why swing a sword when you can set everybody else\'s on fire? The Enchanter makes the whole company more dangerous, and leaves the enemy too dazed to notice.',
      'Lay flame, frost or storm on an ally\'s weapon and every hit carries it. When the company is ready to charge, Mass Enchant spreads that gift to everyone around you.',
      'You have a crueler side as well. Puppet String tugs at a foe\'s mind and turns their weapon on their own friends.',
      'You may not land the final blow, but you will be behind it. Play the Enchanter if you like lifting your allies, bending minds, and pulling strings.',
      'Whose blade will you light?'],
    alchemist: [
      'Every battle is a recipe. The Alchemist is a support who fights with a belt of flasks, lobbing them over walls and cover to land exactly where they\'re needed.',
      'You don\'t pick from a fixed list of spells. You mix them on the spot. Choose an ingredient, add another, and throw the result. Every pairing makes something different: a blinding flash, a healing draught, a resin that roots a foe in place.',
      'You never run out of ingredients. The challenge is reading the fight and knowing what to brew, and you are at your best when you keep changing the recipe. If an ally falls, your Revival Salts can bring them back to their feet.',
      'Play the Alchemist if you like solving problems, adapting every turn, and having the right flask for the moment.',
      'What will you brew?'],

    // ---- masters
    bard: [
      'Every battle has a rhythm. You decide what it is. The Songweaver is a swift singer whose music carries across the field, lifting friends and unsettling foes.',
      'Your songs reach far and wide, mending the company, quickening their steps or draining the fight from the enemy. Each song banks a verse, and when you have sung enough, Crescendo lets it all out in a wave of sound.',
      'If a tune is working, Play Us On keeps it going while you turn to something else.',
      'You are rarely the center of the fight, but everybody moves to your beat. Play the Songweaver if you like helping the whole company and building toward a grand moment.',
      'What will they sing about you?'],
    shadowknight: [
      'There is no running from the dark. The Shadowknight is an unholy champion who drags foes close and lets them rot.',
      'Dark Grip hauls an enemy into your reach, and from there your poison goes to work. Let it build, let it fester, then use Rupture to tear it all loose at once and drink in the strength it gives you.',
      'You live on what you take. As long as somebody is suffering nearby, you are hard to kill.',
      'You don\'t chase. You collect. Play the Shadowknight if you like heavy armor, creeping doom, and a cruel finish.',
      'Who will you drag down?'],
    shadowmage: [
      'The shortest path is the hole you tear in the world. The Shadowmage is a blade-wielding caster who fights through rifts and vanishes between blows.',
      'Open a pair of rifts and the battlefield folds. You and your allies can step through, and Void Lance can fly in at this end and out at the other, right into a foe who thought they were safe.',
      'Keep moving and striking to gather Charge, then spend it all in a burst of darkness.',
      'It takes some imagination, and it rewards every bit of it. Play the Shadowmage if you like strange angles, fast hands, and being in the wrong place at the right time.',
      'Where will you open the door?'],
    warlord: [
      'A sword wins a duel. A voice wins a war. The Warlord is a commander whose greatest weapon is everybody else.',
      'Mark a foe with Command Strike, and each ally who hits them gives you the authority to act. Spend it on orders: tell a friend to hold, to advance, or to strike right now, out of turn.',
      'Your Doctrine sets the mood for the whole company. Go all in for speed and fury, or dig in and weather the storm. Each comes with a price.',
      'Play the Warlord if you like leading from the front, setting up your friends, and seeing a plan come together.',
      'What are your orders?'],
    assassin: [
      'A name. A price. A promise. The Assassin is a contract killer who chooses a target and does not stop until the work is done.',
      'Sign Contract marks your victim. They can\'t hide from you, and ending them yourself lets you melt back into the shadows, ready for the next. If they are already bleeding out, Coup de Grâce finishes what others started.',
      'You are not built for a brawl. Choose well, strike from hiding, and always know your way out.',
      'Play the Assassin if you like picking a target, making a clean kill, and leaving no trace.',
      'Whose name is on the contract?'],
    spellbow: [
      'Why choose between a bow and a spell? The Spellbow is an elemental archer whose arrows burst into flame, spray ice and leap with lightning.',
      'Every shot does something more after it lands, spreading to whoever stands too close. Layer the elements on your enemies, then loose Prism Burst and watch it feed on all of them together.',
      'You are just as hard to pin down as you are to stand near. After you shoot, a short blink carries you away from trouble.',
      'Mind where your friends are standing, because fire isn\'t picky. Play the Spellbow if you like flashy shots, quick escapes, and chain reactions.',
      'Which element will you loose?'],
    paladin: [
      'Judgment is coming, and it\'s wearing plate. The Paladin is a holy avenger who names the guilty and leads the whole company against them.',
      'A foe you have Judged suffers more from every hand raised against them, so your mark makes everybody stronger. Spread it across the field and call Judgement Day, and the light strikes them all wherever they stand.',
      'You are a protector too. You take the sting out of heavy blows meant for your friends, and you will give your own strength to raise the fallen.',
      'Play the Paladin if you like righteous fury, shared victories, and standing between your friends and harm.',
      'Who will answer for it?'],
    blood_knight: [
      'Power has a price, and you are happy to pay it. The Blood Knight is an armored juggernaut who borrows strength against their own life.',
      'Many of your arts cost blood, and all of it is remembered as Debt. Let it grow, keep your foes bleeding, then call for Reckoning and make the enemy settle the bill.',
      'You are at your most frightening when badly hurt. That is when Crimson Tithe opens up, drinking the wounds of others to close your own.',
      'It\'s a dangerous balance, and a thrill to hold. Play the Blood Knight if you like living on the edge and turning the tables at the last moment.',
      'What are you willing to pay?'],
    warden: [
      'The forest does not move aside. The Warden is a bark-skinned giant who makes the battlefield grow wild, then uses every inch of it.',
      'Your roots hold foes where they stand and leave living ground behind them. Thorns spread, vines tighten, and the more of the field you claim, the worse it is to fight there. Root Walk lets you sink into your own growth and rise somewhere else entirely.',
      'You don\'t heal. You endure, and you make sure nobody leaves.',
      'Play the Warden if you like controlling space, trapping enemies, and turning the land itself against them.',
      'Will anything get out?'],
    siegebreaker: [
      'Every wall has a weak spot. You are it. The Siegebreaker is an armored gunner who brings a war engine\'s worth of trouble to the field.',
      'Dig In plants you in place and turns you into a fortress with a very long reach. From there, Bombardment drops shells on anybody who bunches up, and your bolts punch straight through shields and barriers.',
      'The catch is that you can\'t move while dug in, so choosing your ground means everything. If they do reach you, a blast at point blank usually sends them back.',
      'Play the Siegebreaker if you like heavy firepower, good positioning, and knocking things down.',
      'What will you bring down?'],
    zen_archer: [
      'Look up. Too late. The Zen Archer is an acrobat of the high ground who treats cliffs like stairs and rooftops like roads.',
      'Height is your weapon. The farther you stand above a foe, the harder you hit. Skyward Leap carries you over walls and heads to the perfect perch, and Heaven\'s Descent brings you crashing back down.',
      'Wind and heel do the rest. Knock your enemies back, and preferably off something tall.',
      'Every map becomes a playground, and every ledge a chance. Play the Zen Archer if you like constant movement, clever footing, and fighting from above.',
      'How high will you climb?'],
    ranger: [
      'The wild keeps its own law, and you enforce it. The Ranger is a hunter of mages who silences spells and sets the land against intruders.',
      'Cover the ground in thorns with Hail of Thorns, then touch it off with Wildfire and let the flames run. Anybody caught inside will wish they had taken the road.',
      'Spellcasters fare even worse. You strip away their protections, steal their words and shoot them down in the middle of a chant.',
      'You don\'t only win the fight. You ruin the enemy\'s plan for it. Play the Ranger if you like shaping the terrain, shutting down magic, and hunting on your own terms.',
      'What burns first?'],
    beastlord: [
      'You never hunt alone. The Beastlord fights side by side with a Spirit Warder, a loyal beast that moves right after you do.',
      'Your orders shape how it fights. Send it after your prey, keep it close as a guardian, or let it stalk the weak. When you both pounce on the same foe, very little is left.',
      'In a desperate moment, you can merge with your beast, fighting as a single, terrible creature.',
      'You are always thinking for the pair of you, and that is the fun of it. Play the Beastlord if you like a faithful companion, pack tactics, and pinning down your prey from both sides.',
      'Are you ready to run with the pack?'],
    ascetic: [
      'To share a burden is to lighten it. The Ascetic is a spirit monk who ties their soul to an ally and walks through the battle with them.',
      'Spirit Link is the thread that holds it all together. You take on part of your ally\'s pain, and in return your own strikes mend them. The bond runs between you across the field, and foes caught along it will feel your blows as well.',
      'When danger closes in, Spirit Swap trades your places in a blink.',
      'Choose your partner well, because together you are far more than you are apart. Play the Ascetic if you like close teamwork, selfless defense, and quiet strength.',
      'Who will you bind yourself to?'],
    inquisitor: [
      'Every sin finds its way home. The Inquisitor is a zealot who lifts curses from the faithful and hands them to the guilty.',
      'Poison, weakness, fear: with Absolve, an ally\'s suffering becomes an enemy\'s. The more afflictions a foe carries, the more your holy strikes hurt, so every ailment on the field is a weapon waiting for you.',
      'Your mercy has a cost. Blood Offering heals a friend with your own life, so spend it wisely.',
      'You thrive when things get ugly. Play the Inquisitor if you like turning the enemy\'s tricks against them and healing with an edge.',
      'Who deserves it more?'],
    stormcaller: [
      'Thunder is only the warning. The Stormcaller is a wild mage who gathers the storm piece by piece, then lets it break.',
      'Your strikes build Charge. Bolt Rush turns you into living lightning, tearing through anybody in your path and crackling with more power on the other side. Spend that power to shield a friend, or pour it into Tempest Surge and split the sky.',
      'Call down a Thunderstorm and it keeps falling, hunting those who already hum with static.',
      'It\'s loud, it\'s a little unpredictable, and it\'s glorious. Play the Stormcaller if you like building power, bold charges, and a spectacular finish.',
      'Can you hear it coming?']
  };
  // What each class fights with (user, 2026-12-26): [short label, a line about it]. Taken from what its skills scale with in abilities.js; the test checks the label against them.
  const KIND = {
    squire: ['Physical, weapon', 'Your strength and the weapon in your hand do the work, with a shield to back them up.'],
    scout: ['Physical, weapon', 'You fight with quick weapon strikes, helped along by footwork and dirty tricks.'],
    acolyte: ['Magic', 'Your healing and your light both come from magic, not from the weapon you carry.'],
    apprentice: ['Magic', 'Everything you throw is a spell, so your power comes from magic alone.'],
    warrior: ['Physical, weapon', 'Nearly every blow is a weapon strike, so a better blade makes a better Warrior.'],
    sentinel: ['Hybrid: magic and weapon', 'Your runes are pure magic, and you release them through a weapon strike. Magic matters most.'],
    bulwark: ['Physical, weapon', 'Your strength drives both your weapon and the shielding you raise.'],
    rogue: ['Physical, weapon', 'Your blade does the damage, and your coatings ride along with every hit.'],
    monk: ['Physical, unarmed', 'Your body is the weapon. You fight with bare hands or fist weapons, and raw strength behind them.'],
    berserker: ['Physical, weapon', 'All strength, all weapon, no magic.'],
    archer: ['Physical, weapon', 'Your skills are shots from a bow or crossbow, powered by physical strength.'],
    marksman: ['Physical, weapon', 'Your skills are shots from a crossbow or bow, powered by physical strength.'],
    tracker: ['Physical, weapon and traps', 'You strike with your weapon, while your traps hit with physical force of their own.'],
    cleric: ['Magic', 'Your healing and your holy light are all spells, so magic is everything.'],
    druid: ['Magic', 'Growth, healing and thorns are all nature magic.'],
    shaman: ['Magic', 'Your totems, shields and healing all draw on spirit magic.'],
    wizard: ['Magic', 'Pure spellcasting. Your weapon is only there to feed your magic.'],
    necro: ['Magic', 'Your curses, bursts and risen dead all come from dark magic.'],
    enchanter: ['Magic', 'Your own power is magic, though you spend much of it on other people\'s weapons.'],
    alchemist: ['Magic', 'Magic powers your flasks, but they aren\'t spells, so being silenced won\'t stop you from throwing them.'],
    bard: ['Magic', 'Your songs are spells, so magic shapes both the healing and the harm.'],
    shadowknight: ['Hybrid: magic and weapon', 'You carry a heavy weapon, but dark magic does most of the killing.'],
    shadowmage: ['Hybrid: weapon and magic', 'Your strikes blend blade and shadow, so you want physical strength and magic alike.'],
    warlord: ['Physical, weapon', 'You lead with weapon strikes, and your orders put your allies\' weapons to work too.'],
    assassin: ['Physical, weapon', 'Clean, physical weapon work from start to finish.'],
    spellbow: ['Hybrid: weapon and magic', 'The arrow hits with physical force, and the element it carries hits with magic.'],
    paladin: ['Hybrid: weapon and magic', 'Your blows mix steel with holy magic, and your judgments are pure magic.'],
    blood_knight: ['Physical, weapon', 'For all the blood you spill, it is strength and steel that do the damage.'],
    warden: ['Hybrid: weapon and magic', 'Your heavy blows are physical, while your roots, vines and thorns are nature magic.'],
    siegebreaker: ['Physical, weapon and explosives', 'Your bolts come from your weapon, while your shells and powder hit with physical force of their own.'],
    zen_archer: ['Physical, weapon and body', 'You mix weapon strikes with kicks and leaps, all driven by physical strength.'],
    ranger: ['Hybrid: weapon and magic', 'Your shots are physical, your fire is magic, and your thorns are a little of each.'],
    beastlord: ['Physical, weapon', 'You fight with strength and steel, and a touch of nature magic calls your beast to your side.'],
    ascetic: ['Hybrid: unarmed and magic', 'Your palm strikes are physical, while the bond you share with your ally is spirit magic.'],
    inquisitor: ['Magic', 'You may carry a mace or a sword, but every lash and brand is holy magic.'],
    stormcaller: ['Magic', 'The storm is all magic, from the smallest spark to the last bolt.']
  };
  window.GAME_DATA = window.GAME_DATA || {};
  window.GAME_DATA.meet = M;
  window.GAME_DATA.meetKind = KIND;
})();
