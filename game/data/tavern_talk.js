/* Taverns v2, Phase C, part 1: faction talk (design/taverns_v2.md). Needs campaign.js (C.LORE, C.learn, C.rumourState, C.dossier)
   and taverns.js (the keeper settles unverified talk about the local owner, as with whispers).
   - On most visits (C.TALK.chance, by place and day) somebody in the room talks about one of the human factions (the Crown, the
     Syndicate, the Synod, the Broken Banner, the Hearthwatch; the realm after the union). Fallen factions are not talked about.
   - Four kinds of talk:
       where  (worked out from the live world: the faction's seat or nearest place, by compass direction and rough distance from
               here, the area they hold most of, and where their ground meets another faction's)
       leader (C.LORE kind 'figure': what the leader is like, and stories about them)
       ideal  (C.LORE kind 'ideal': what the faction believes)
       story  (C.LORE kind 'story': deeds the faction is praised or blamed for)
   - Lines about where a faction is are always true. Stories (and leader stories) carry `truth` and a `follow` visit: visiting the place
     settles them (campaign.js C.lore), and so does the keeper once you are a regular (taverns.js). False ones have a `falseText`.
   - Everything heard goes into the faction's dossier. Where-lines are kept as heard, with the place and day (the last three per faction); a where-line is only said when it is not
     already among them (a new tavern, or the borders have moved).
   - Faction lore is 25 lines per faction: ideals, customs (kind 'custom'), what rivals say (kind 'view'), the leader and officers
     (kind 'figure'), and stories.
   - General rumours (C.HEARSAY, about a hundred): local gossip by human area (only in that area's taverns), the other races' lands
     as humans tell it, and old tales. They are never listed anywhere. Some name a real place; true or false, the first arrival
     there after hearing one queues a short note (shown with the dossier news as a toast).
   - Wars and allies (kind 'ties', worked out from the live world like where-lines): who a faction is at war with, how long, who
     started it, how it is going (places taken or lost lately, an army at a gate, a siege), talk of terms; its ally; a truce; a quarrel
     that has not come to war yet. Talked about twice as often while the faction is at war. Kept and shown like where-lines.
   State: st.world.tvTalk { where: { faction: [{ day, at, text }] }, ties: { faction: [...] } } and st.world.tvGen { heard: { id: day }, noted: { id: day },
   notes: [id] }, both made on first use. */
(function () {
  function go() {
    const C = window.GAME_CAMPAIGN, S = window.GAME_SAVE;
    if (!C || !S || !C.LORE || !C.learn || !C.rumourState || !C.dossier || !C.tavernVisit || !C.KEEPERS || !C.TV_PEOPLE || !C.ownerOf || C.TALK) return false;
    const D = window.GAME_DATA;
    const hsh = s => { let x = 2166136261; s = String(s); for (let i = 0; i < s.length; i++) { x ^= s.charCodeAt(i); x = Math.imul(x, 16777619); } x ^= x >>> 16; x = Math.imul(x, 0x85ebca6b); x ^= x >>> 13; x = Math.imul(x, 0xc2b2ae35); x ^= x >>> 16; return x >>> 0; };
    const pick = (a, s) => a[hsh(s) % a.length];
    const nm = id => (C.NODES[id] || {}).name || id;
    const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
    // names as drinkers say them: "the Crown", "Crown country"
    const SHORT = { crown: 'Crown', syndicate: 'Syndicate', synod: 'Synod', broken_banner: 'Banner', hearthwatch: 'Hearthwatch' };
    const bare = f => { const n = C.tvName(f).replace(/^the /i, ''); return SHORT[f] && n.includes(SHORT[f]) ? SHORT[f] : n; },   // a rebel name (4c) is said in full
      the = f => 'the ' + bare(f), land = f => bare(f) + ' country';

    C.TALK = { chance: 65, factions: ['crown', 'syndicate', 'synod', 'broken_banner', 'hearthwatch'], weights: { where: 25, ties: 25, leader: 20, ideal: 10, story: 25, custom: 10, view: 10 }, keep: 3, tiesAtWar: 2,
      hearsay: 45, hearsayWeights: { local: 50, tale: 25, abroad: 25 },
      dirs: ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'] };

    // ---- what the room says: ideals, leaders and stories (all depth 0; stories true or false, settled by a visit) ----
    const T = (id, f, kind, text, o) => { C.LORE[id] = Object.assign({ id, faction: f, kind, depth: 0, text, talk: true }, o || {}); };
    const Y = (visit) => ({ truth: true, follow: { visit } }), N = (visit, falseText) => ({ truth: false, follow: { visit }, falseText });
    // --- the Crown: Lord Marshal Voss ---
    T('tk_c_i1', 'crown', 'ideal', 'Ask a Crown man what the realm needs and he says a king. Ask him which king and he says the law will tell us, in good time.');
    T('tk_c_i2', 'crown', 'ideal', 'The Crown believes a road is a promise. Keep it open and safe, and the rest of the realm will follow it home.');
    T('tk_c_l1', 'crown', 'figure', 'Lord Marshal Voss is up before his sergeants and walks the gate himself. The Swords say he has never asked a man to stand a watch he would not.');
    T('tk_c_l2', 'crown', 'figure', 'Voss doesn\'t drink at feasts. He lets the cup be filled, holds it through the toasts, and leaves it full on the table when he goes.');
    T('tk_c_l3', 'crown', 'figure', 'They say Voss sends coin every winter to the widows of the men he lost at Marrow Ford, and signs the letters with no name.', Y('sheepfold'));
    T('tk_c_l4', 'crown', 'figure', 'Voss keeps the old king\'s crown in a strongbox at Dunmere Keep, and tries it on when nobody is watching.', N('dunmere_keep', 'Dunmere\'s strongroom holds tax rolls and a mouse. The castellan laughs until he has to sit down.'));
    T('tk_c_s1', 'crown', 'story', 'When the Duskwater flooded two springs back, Crown Swords carried grain sacks on their own backs for a week and asked nothing for it.', Y('duskwater_mill'));
    T('tk_c_s2', 'crown', 'story', 'The Crown broke a whole band of raiders at Beacon Hill last autumn, with no help from anybody.', N('beacon_hill', 'The beacon-keeper remembers it differently: Banner riders did most of the fighting, and the Swords came up afterwards to take the prisoners.'));
    T('tk_c_s3', 'crown', 'story', 'A Crown tithe-man at Harrow Farms took the seed grain along with the harvest, and the lord who sent him called it a clerical error.', Y('harrow_farms'));
    T('tk_c_s4', 'crown', 'story', 'The Crown hanged a boy at Kingsway Cross for poaching one hare.', N('kingsway_cross', 'The boy was fined, flogged and sent home. Hard enough, but nobody hanged for a hare.'));
    // --- the Syndicate: Factor Odile Crane ---
    T('tk_y_i1', 'syndicate', 'ideal', 'The Syndicate says a fair price is the only fair thing left in the realm. Nobody can prove them wrong, which is how they like it.');
    T('tk_y_i2', 'syndicate', 'ideal', 'To a Syndicate factor a war is a bad debt and a famine is a bad debt. They\'d rather lend you bread than bury you.');
    T('tk_y_l1', 'syndicate', 'figure', 'Factor Odile Crane reads every contract twice: once for what it says, and once for what it forgot to say.');
    T('tk_y_l2', 'syndicate', 'figure', 'Nobody has seen Crane lose her temper. Her clerks say she lowers her voice instead, and that\'s worse.');
    T('tk_y_l3', 'syndicate', 'figure', 'Crane once tore up a fishing village\'s whole debt after a storm sank its boats, and paid the Partners the difference from her own purse.', Y('greywater_landing'));
    T('tk_y_l4', 'syndicate', 'figure', 'Crane started out as a cutpurse on the Low Docks, and she still keeps her old knife in her boot.', N('low_docks', 'Nobody on the Low Docks ever heard of her. She came up through the counting-house at Gildhaven, from a family of clerks.'));
    T('tk_y_s1', 'syndicate', 'story', 'The Syndicate paid for the Stonebridge span when the old bridge fell, and charged no toll on it for the first year.', Y('stonebridge'));
    T('tk_y_s2', 'syndicate', 'story', 'In the hungry winter the Syndicate opened its grain houses free to everyone.', N('grain_exchange', 'The grain went out, right enough, at a third of the price, and written down against every name. Cheap, yes. Free, no.'));
    T('tk_y_s3', 'syndicate', 'story', 'Half the cells in Debtors\' Tower hold folk whose debts were bought up from somebody else, so the Syndicate could call them all in at once.', Y('debtors_tower'));
    T('tk_y_s4', 'syndicate', 'story', 'The Syndicate sank a Crown grain barge at Canalgate to push up the price of flour.', N('canalgate', 'The lock-keepers at Canalgate saw it go down: a rotten hull and an overloaded hold. Nobody needed to sink it.'));
    // --- the Synod: Archon Ilvane ---
    T('tk_sy_i1', 'synod', 'ideal', 'The Synod holds that every spell leaves a mark on the world, and somebody has to write down where it fell.');
    T('tk_sy_i2', 'synod', 'ideal', 'The Synod\'s faithful say a ward is a kindness you never see. Nothing happens, and that\'s the whole point.');
    T('tk_sy_l1', 'synod', 'figure', 'Archon Ilvane walks the wardstones of Vol\'Dun at dusk and touches each one, as if she were counting them.');
    T('tk_sy_l2', 'synod', 'figure', 'Ilvane answers letters in her own hand. They\'re short and polite, and they never say yes or no until the third one.');
    T('tk_sy_l3', 'synod', 'figure', 'When a wild spell went off at Pilgrim\'s Stair, Ilvane rode out herself and sat with the burned until the healers came.', Y('pilgrims_stair'));
    T('tk_sy_l4', 'synod', 'figure', 'Ilvane hasn\'t slept in eleven years. A ward keeps her awake, and she reads through every night.', N('scriptorium_row', 'The scribes on Scriptorium Row laugh at that. She sleeps like anyone else, they say, and she snores.'));
    T('tk_sy_s1', 'synod', 'story', 'The Synod hospice at Sunwheel Chapel took in the fever-sick when every other door was shut.', Y('sunwheel_chapel'));
    T('tk_sy_s2', 'synod', 'story', 'A Synod warden turned back a wild fire-spell on the Harvest Road with nothing but chalk and a prayer.', N('harvest_road', 'The farmers on the Harvest Road say the fire burned out on the wet stubble. The warden came the next morning and wrote it down.'));
    T('tk_sy_s3', 'synod', 'story', 'The Synod burned a village\'s books at Pale Vigil, the almanacs and the recipe-books too, in case one of them was a grimoire.', Y('pale_vigil'));
    T('tk_sy_s4', 'synod', 'story', 'The Synod keeps a list of every child born with the gift, and takes them away at seven.', N('orchard_row', 'The clerks at Orchard Row do keep a list of gifted children, and they visit. They do not take them, at seven or any other age.'));
    // --- the Broken Banner: Captain Old Standard ---
    T('tk_b_i1', 'broken_banner', 'ideal', 'The Banner says a soldier\'s oath is to the people behind the wall, and a lord who forgets that\'s no lord of theirs.');
    T('tk_b_i2', 'broken_banner', 'ideal', 'Banner riders hold that nobody is left behind: not the wounded, not the dead, not a village in the snow.');
    T('tk_b_l1', 'broken_banner', 'figure', 'Captain Old Standard still wears the blue of the old king\'s army, patched so often there\'s more patch than coat.');
    T('tk_b_l2', 'broken_banner', 'figure', 'Old Standard knows every rider by name, and every rider\'s horse, and which of the two he trusts more.');
    T('tk_b_l3', 'broken_banner', 'figure', 'When raiders hit Lowmeadows, Old Standard rode in at the front, past sixty, with the torn banner on his lance.', Y('lowmeadows'));
    T('tk_b_l4', 'broken_banner', 'figure', 'Old Standard was a royal prince once, and gave up the crown to stay with his men.', N('outlaws_rest', 'His riders at Outlaw\'s Rest nearly choke laughing. He was a farrier\'s son, they say, and he still shoes his own horse.'));
    T('tk_b_s1', 'broken_banner', 'story', 'The Banner dug Gullsong out after the storm-tide, and rode off before anybody could thank them.', Y('gullsong'));
    T('tk_b_s2', 'broken_banner', 'story', 'The Banner never takes a coin from a village. Everything they have was given freely.', N('heron_hide', 'At Heron Hide they put it plainly: the Banner asks, and asks politely, and nobody has ever said no twice.'));
    T('tk_b_s3', 'broken_banner', 'story', 'A Banner band took a Crown tax cart on the Widow\'s Barrow road and kept the silver, every coin of it.', Y('widows_barrow'));
    T('tk_b_s4', 'broken_banner', 'story', 'The Banner burned a farm at Hobb\'s Reach with the family still inside.', N('hobbs_reach', 'The farm at Hobb\'s Reach did burn, from a lamp in the hayloft. The family got out, and Banner riders helped them rebuild.'));
    // --- the Hearthwatch: Mother Agathe ---
    T('tk_h_i1', 'hearthwatch', 'ideal', 'The Hearthwatch believe nobody should freeze outside a door that could be opened. That\'s the whole of it, they say.');
    T('tk_h_i2', 'hearthwatch', 'ideal', 'Ask a Hearth-Friend whose side they\'re on, and they\'ll ask whether you have eaten.');
    T('tk_h_l1', 'hearthwatch', 'figure', 'Mother Agathe is older than anyone at the priory can count, and her needle has never slowed.');
    T('tk_h_l2', 'hearthwatch', 'figure', 'Agathe never asks a guest\'s name. She gives them one for the night, and it\'s always a kind one.');
    T('tk_h_l3', 'hearthwatch', 'figure', 'Agathe once met an Inquisition patrol at the priory door alone, and talked them out of coming in before the soup went cold.', Y('hearthstone_priory'));
    T('tk_h_l4', 'hearthwatch', 'figure', 'Mother Agathe can heal any wound with a touch of her hand.', N('millstream', 'At Millstream they say she heals with clean water, boiled linen and a stern word. It works more often than a touch would.'));
    T('tk_h_s1', 'hearthwatch', 'story', 'The Drowned Chapel kept its lamps lit all through the flood, and every boat that steered by them came home.', Y('drowned_chapel'));
    T('tk_h_s2', 'hearthwatch', 'story', 'Nobody has ever been taken from under a Hearthwatch roof. Not once, not by anyone.', N('brimstone_chapel', 'At Brimstone Chapel they remember the night the Inquisition took a hedge-mage out of the loft. Agathe has not forgiven it.'));
    T('tk_h_s3', 'hearthwatch', 'story', 'The Hearthwatch hid a deserter who had robbed a Crown toll barn, and sent the sergeant who came for him away with soup.', Y('millstream'));
    T('tk_h_s4', 'hearthwatch', 'story', 'The Hearthwatch take in orphans and sell the strong ones to the Syndicate as runners.', N('hearthstone_priory', 'The priory\'s foundlings drive its carts and keep its gardens. None has ever been sold, and Brother Teodor would break the arm of anyone who tried.'));

    // ---- more faction talk (2026-11-29: 25 lines per faction): a third ideal, customs, what rivals say, officers, more stories ----
    // --- the Crown ---
    T('tk_c_i3', 'crown', 'ideal', 'A Crown man will tell you the realm is a house. You may not like the landlord, but you don\'t burn the house down.');
    T('tk_c_c1', 'crown', 'custom', 'Crown Swords salute the empty throne at Crown Keep every dawn. Nobody has sat in it for years, and nobody skips the salute.');
    T('tk_c_c2', 'crown', 'custom', 'In Crown country a toll barn rings its bell at noon, and any traveller in earshot may sit for a cup of water, free, by old law.');
    T('tk_c_c3', 'crown', 'custom', 'A Crown wedding isn\'t proper until a sergeant has witnessed it. Most sergeants charge a cup of ale for the trouble.');
    T('tk_c_v1', 'crown', 'view', 'A Syndicate factor on the Crown: "A hundred laws, and not a coin to enforce one of them."');
    T('tk_c_v2', 'crown', 'view', 'A Banner rider on the Crown: "They polish the throne every morning. They never once polished our graves."');
    T('tk_c_v3', 'crown', 'view', 'A Synod warden on the Crown: "Honest men, mostly. Honest men are the easiest to frighten."');
    T('tk_c_o1', 'crown', 'figure', 'Captain Edwyn Harte drills the Swords at Crown Keep in the rain on purpose. The enemy won\'t wait for sunshine, he says.');
    T('tk_c_o2', 'crown', 'figure', 'The sergeant at Rivermeet has buried two brothers in Crown blue, and he still signs on again every spring.');
    T('tk_c_o3', 'crown', 'figure', 'The heralds at Herald\'s Cross read every proclamation aloud, even the ones that say the opposite of last week\'s.');
    T('tk_c_l5', 'crown', 'figure', 'Voss walked the whole Kingsway on foot one winter to see the roads for himself, and three toll-keepers were gone by spring.', Y('old_milestone'));
    T('tk_c_l6', 'crown', 'figure', 'Voss challenged a Syndicate factor to a duel over a loan, and the factor fainted on the spot.', N('golden_reach', 'At Golden Reach they remember the quarrel. Voss paid the loan in full, and said nothing at all.'));
    T('tk_c_s5', 'crown', 'story', 'Crown Swords held the Signal Tower for nine days against raiders, so the beacons could warn the valley.', Y('signal_tower'));
    T('tk_c_s6', 'crown', 'story', 'Crown recruiters at the Muster Field took boys of fourteen last spring, and wrote them down as sixteen.', Y('muster_field'));
    T('tk_c_s7', 'crown', 'story', 'The Crown sold the old king\'s horses to the Syndicate to pay its debts.', N('crownwatch_inn', 'The Crownwatch Inn still stables two of them, fat and grey and very much the Crown\'s.'));
    // --- the Syndicate ---
    T('tk_y_i3', 'syndicate', 'ideal', 'The Syndicate says a promise written down is worth ten spoken. They hold a great many written promises.');
    T('tk_y_c1', 'syndicate', 'custom', 'A Syndicate deal is sealed with a pinch of salt on the ledger. Spill it and the deal is off, so factors guard the salt like gold.');
    T('tk_y_c2', 'syndicate', 'custom', 'Syndicate clerks wear ink on the right thumb as a mark of rank. The darker the stain, the more ledgers they keep.');
    T('tk_y_c3', 'syndicate', 'custom', 'Every Syndicate counting-house keeps one lamp burning all night, so the money never sits in the dark.');
    T('tk_y_v1', 'syndicate', 'view', 'A Crown sergeant on the Syndicate: "They never draw a sword. They just buy the forge."');
    T('tk_y_v2', 'syndicate', 'view', 'A Hearthwatch sister on the Syndicate: "They feed you in winter and send the bill in spring."');
    T('tk_y_v3', 'syndicate', 'view', 'A Banner quartermaster on the Syndicate: "The best arrows in the realm, at the worst price in the realm."');
    T('tk_y_o1', 'syndicate', 'figure', 'Agent Hester Marsh trains the Syndicate\'s runners at Gildhaven. They say she can tell a lie by how a man counts his change.');
    T('tk_y_o2', 'syndicate', 'figure', 'The factor at Rivermeet keeps a second ledger that nobody has seen. His clerks swear it\'s only for birthdays.');
    T('tk_y_o3', 'syndicate', 'figure', 'The weighmasters at the Weighhouse swear on a brass scale, not a holy book. Cheating the scale is the one crime they never forgive.');
    T('tk_y_l5', 'syndicate', 'figure', 'Crane paid the ransom for a kidnapped barge crew out of Syndicate coffers, then sent the bill to the kidnappers\' families.', Y('barge_landing'));
    T('tk_y_l6', 'syndicate', 'figure', 'Crane has a twin sister who signs half her letters, and nobody can tell the two apart.', N('ledgerhall', 'The clerks at Ledgerhall have handled her letters for years. One hand, one Crane, and no sister.'));
    T('tk_y_s5', 'syndicate', 'story', 'The Syndicate pays the Brassbell watch out of its own purse, so the river towns sleep easier.', Y('brassbell'));
    T('tk_y_s6', 'syndicate', 'story', 'Syndicate men bought every boat at Old Toll in a bad year, then rented them back to the fishermen who sold them.', Y('old_toll'));
    T('tk_y_s7', 'syndicate', 'story', 'The Syndicate forgives every debt in a widow\'s first year of mourning.', N('mercers_row', 'On Mercers\' Row they tell it plainly: the interest stops for a year. The debt does not.'));
    // --- the Synod ---
    T('tk_sy_i3', 'synod', 'ideal', 'The Synod teaches that power without a name is the most dangerous kind. So they name everything, and write it down twice.');
    T('tk_sy_c1', 'synod', 'custom', 'In Synod country a child\'s first word is written in the parish book. Mothers lie about it, mostly.');
    T('tk_sy_c2', 'synod', 'custom', 'The Synod\'s faithful chalk a small circle on the doorstep at the new moon, to keep stray magic out. The rain washes it off, and they draw it again.');
    T('tk_sy_c3', 'synod', 'custom', 'A Synod funeral ends with the scribe reading out the dead one\'s whole entry, good and bad. Families pay well for a kind scribe.');
    T('tk_sy_v1', 'synod', 'view', 'A Crown lord on the Synod: "Useful priests. I only wish they didn\'t write everything down."');
    T('tk_sy_v2', 'synod', 'view', 'A Syndicate factor on the Synod: "Our best customers. They buy ink by the barrel."');
    T('tk_sy_v3', 'synod', 'view', 'A hedge-mage on the road, on the Synod: "Be polite, keep your hands where they can see them, and never give them your real name."');
    T('tk_sy_o1', 'synod', 'figure', 'Warden Cassia Vell keeps the wards of Vol\'Dun. They say she has walked into three wild-magic storms and out of all three.');
    T('tk_sy_o2', 'synod', 'figure', 'Inquisitor-Captain Brannoc Thorne reads every charge aloud before he arrests anyone, and he has never skipped a word.');
    T('tk_sy_o3', 'synod', 'figure', 'The clerk at Orchard Row has a memory like a shut book. Say a thing once in that town and it\'s on the record by supper.');
    T('tk_sy_l5', 'synod', 'figure', 'Ilvane once had her own name entered in the Inquisition\'s book, for a spell she cast as a girl. The entry is still there.', Y('blackstone_archive'));
    T('tk_sy_l6', 'synod', 'figure', 'There have been seven Archons called Ilvane, and it\'s the same woman wearing each one\'s face.', N('synod_gardens', 'The gardeners at Synod Gardens tend the old Archons\' graves. Not one of them was called Ilvane.'));
    T('tk_sy_s5', 'synod', 'story', 'Synod lamplighters walk Lampwright Street every night, so nobody in Vol\'Dun has to come home in the dark.', Y('lampwright_street'));
    T('tk_sy_s6', 'synod', 'story', 'The Synod fined a farmer at Greenway Ford over a scarecrow, saying its eyes were painted in a warding hand.', Y('greenway_ford'));
    T('tk_sy_s7', 'synod', 'story', 'The Synod walled up a whole cloister of nuns who wouldn\'t give up their books.', N('sunken_cloister', 'The cloister sank into soft ground years ago, walls and all. The nuns walked out first, carrying their books.'));
    // --- the Broken Banner ---
    T('tk_b_i3', 'broken_banner', 'ideal', 'The Banner holds that a king who sends men to die owes them their names on a stone. Until somebody pays, they keep the debt themselves.');
    T('tk_b_c1', 'broken_banner', 'custom', 'A Banner rider cuts one thread from the torn banner on the day they join. They wear it sewn inside the collar, and they\'re buried with it.');
    T('tk_b_c2', 'broken_banner', 'custom', 'The Banner eat standing up, the way they did on the march. Asking a rider to sit down to supper is an insult, or a proposal.');
    T('tk_b_c3', 'broken_banner', 'custom', 'Every Banner camp keeps an empty place at the fire for the ones who didn\'t come back from Marrow Ford.');
    T('tk_b_v1', 'broken_banner', 'view', 'A Crown sergeant on the Banner: "Deserters with good manners. Still deserters."');
    T('tk_b_v2', 'broken_banner', 'view', 'A Hearthwatch sister on the Banner: "They bring their wounded to our door and their thanks a year later. Both arrive."');
    T('tk_b_v3', 'broken_banner', 'view', 'A Syndicate clerk on the Banner: "They pay in full, eventually, with somebody else\'s silver."');
    T('tk_b_o1', 'broken_banner', 'figure', 'Sergeant Mags Rook, the Banner\'s quartermaster, counts the arrows twice. She has never lost one, they say, or forgiven a rider who did.');
    T('tk_b_o2', 'broken_banner', 'figure', 'Wil Fenn shoes the Banner\'s horses badly and laughs about it. The horses don\'t seem to mind.');
    T('tk_b_o3', 'broken_banner', 'figure', 'The Banner\'s lookouts at Carrow Tower can tell a Crown patrol from a merchant train by the dust it raises.');
    T('tk_b_l5', 'broken_banner', 'figure', 'Old Standard rode alone into the Hungry Mile to bring back a rider\'s body, and nobody there dared to stop him.', Y('hungry_mile'));
    T('tk_b_l6', 'broken_banner', 'figure', 'Old Standard can\'t read. A boy reads him his letters and writes his answers.', N('ragged_fence', 'At Ragged Fence they show you a letter in his own hand: crabbed, misspelled, and entirely his.'));
    T('tk_b_s5', 'broken_banner', 'story', 'Banner riders kept the Gallows Hill road open every night of the plague summer, so the carts could get through.', Y('gallows_hill'));
    T('tk_b_s6', 'broken_banner', 'story', 'The Banner turned a Crown toll-man out of his house at Fallow Gate and drank his cellar dry.', Y('fallow_gate'));
    T('tk_b_s7', 'broken_banner', 'story', 'The Banner broke the siege of the Marchwardens\' Post and lost not one rider doing it.', N('marchwardens_post', 'The wardens at the post remember it: eleven riders fell that day, and the Banner still names them every spring.'));
    // --- the Hearthwatch ---
    T('tk_h_i3', 'hearthwatch', 'ideal', 'The Hearthwatch say mercy isn\'t softness. It\'s the hardest thing they know, and they do it every day.');
    T('tk_h_c1', 'hearthwatch', 'custom', 'A Hearthwatch door has no lock, only a latch on the inside. Anyone may lift it from outside, if they knock first.');
    T('tk_h_c2', 'hearthwatch', 'custom', 'Hearth-Friends never eat until the last guest is served. Guests learn to eat fast, so the sisters get their supper hot.');
    T('tk_h_c3', 'hearthwatch', 'custom', 'Every guest at a Hearthwatch chapel leaves one stitch in the common quilt. Some of the quilts are older than the chapels.');
    T('tk_h_v1', 'hearthwatch', 'view', 'A Synod inquisitor on the Hearthwatch: "They hide what we hunt. Some days I\'m glad of it."');
    T('tk_h_v2', 'hearthwatch', 'view', 'A Crown lord on the Hearthwatch: "Harmless old women with very long memories."');
    T('tk_h_v3', 'hearthwatch', 'view', 'A Banner rider on the Hearthwatch: "The only door that never asked me which side I was on."');
    T('tk_h_o1', 'hearthwatch', 'figure', 'Brother Teodor keeps the door at Hearthstone Priory. He was a soldier once, and he still stands watch like one.');
    T('tk_h_o2', 'hearthwatch', 'figure', 'Nell drives the priory\'s mule-cart and knows every chapel between the river and the hills, and which of them has the good soup.');
    T('tk_h_o3', 'hearthwatch', 'figure', 'The sisters at the Drowned Chapel keep a boat tied at the door, in case the river comes back.');
    T('tk_h_l5', 'hearthwatch', 'figure', 'Agathe sewed a shroud for a Synod inquisitor who died at her door, and sent it to his mother with a letter.', Y('mirefen'));
    T('tk_h_l6', 'hearthwatch', 'figure', 'Mother Agathe was the old king\'s sweetheart, and the priory was his gift to her.', N('whitestone_abbey', 'The monks at Whitestone laugh it off. The priory was a ruin when she found it, and she paid for the roof with her sewing.'));
    T('tk_h_s5', 'hearthwatch', 'story', 'The Hearthwatch kept a fever ward open at Cask Hollow all winter, with three sisters and one kettle.', Y('cask_hollow'));
    T('tk_h_s6', 'hearthwatch', 'story', 'The Hearthwatch sheltered the raider who burned the Tithe Barn, and wouldn\'t give him up.', Y('tithe_barn'));
    T('tk_h_s7', 'hearthwatch', 'story', 'Hearthwatch bread never goes stale. The sisters bless it with a word.', N('applecourt', 'At Applecourt the baker tells you the truth: it is honey in the dough, and it keeps a week.'));

    // ---- general rumours (hearsay): not about one faction, never saved to a list. local (by human area), abroad (other races'
    //      lands), tale (old tales and the old king). Some name a real place (`visit`); true or false, the first arrival there after
    //      hearing it gives a short `note` saying how it really is. ----
    C.HEARSAY = [];
    const G = (id, kind, area, text, visit, truth, note) => C.HEARSAY.push(Object.assign({ id, kind, text }, area ? { area } : {}, visit ? { visit, truth, note } : {}));
    // --- the Crownlands ---
    G('hs_cl1', 'local', 'crownlands', 'The miller at Duskwater swears his wheel turns backwards the night before a storm.', 'duskwater_mill', false, 'The Duskwater wheel turns the right way, storm or no storm. The miller winks at you.');
    G('hs_cl2', 'local', 'crownlands', 'Two families at Wheatvale haven\'t spoken in forty years over a boundary stone. Their grandchildren just got married.', 'wheatvale', true, 'At Wheatvale the old boundary stone wears a wedding garland.');
    G('hs_cl3', 'local', 'crownlands', 'Somebody keeps leaving fresh flowers at the Old Milestone, and nobody knows who.', 'old_milestone', true, 'Fresh flowers at the Old Milestone, just as they said.');
    G('hs_cl4', 'local', 'crownlands', 'The geese at Sheepfold chased off a tithe-man last week. The village is very proud of its geese.');
    G('hs_cl5', 'local', 'crownlands', 'The Pennant Green fair sold out of ribbons by noon. Some say a lord\'s daughter bought the lot.');
    G('hs_cl6', 'local', 'crownlands', 'Applecourt\'s cider came in sour this year. The cider-wives blame the bees.');
    G('hs_cl7', 'local', 'crownlands', 'The well at Pilgrim\'s Well grants a wish if you drop in a silver penny.', 'pilgrims_well', false, 'The well at Pilgrim\'s Well grants nothing but a cold drink, though its bottom shines with pennies.');
    G('hs_cl8', 'local', 'crownlands', 'The shepherds at Hollow Fields saw a white stag come down to drink at dusk, three nights running.');
    G('hs_cl9', 'local', 'crownlands', 'Ploughman\'s Ford has flooded the road again. The carters are going round by the Boundary Elm.');
    G('hs_cl10', 'local', 'crownlands', 'A serving girl at the Crownwatch Inn turned down a knight\'s proposal in front of the whole common room. Twice.');
    G('hs_cl11', 'local', 'crownlands', 'Somebody stole the clapper from the bell at Whitestone Abbey. The monks have been ringing it with a ladle.', 'whitestone_abbey', true, 'Whitestone\'s bell sounds wrong. A monk on a ladder is ringing it with a ladle.');
    G('hs_cl12', 'local', 'crownlands', 'The harvest at Willow Flats was the best in ten years. The tithe-men are already on the road.');
    G('hs_cl13', 'local', 'crownlands', 'The fire on Beacon Hill went out on its own last month, for the first time anyone remembers.', 'beacon_hill', false, 'The fire on Beacon Hill burns as it always has. It went out once, the keeper admits, when he fell asleep.');
    G('hs_cl14', 'local', 'crownlands', 'The cat at the Tithe Barn has had kittens in the grain again, and nobody has the heart to move them.');
    G('hs_cl15', 'local', 'crownlands', 'The Boundary Elm is dying, they say, and when it falls the old borders go with it.', 'boundary_elm', false, 'The Boundary Elm is green to the top. Whoever said it was dying never walked out to look.');
    // --- the Marches ---
    G('hs_fm1', 'local', 'free_marches', 'A peddler at Wayfarer\'s Rest is selling maps of the Marches. Half the roads on them don\'t exist.');
    G('hs_fm2', 'local', 'free_marches', 'Near Bandit Ford there\'s a second ford that only shows in a dry August. Smugglers wait all year for it.');
    G('hs_fm3', 'local', 'free_marches', 'The widows of Widow\'s Barrow light a fire on the barrow-top one night a year. Nobody else is invited.');
    G('hs_fm4', 'local', 'free_marches', 'Gullsong lost three boats in the last storm. They held the burials on the beach, with empty coffins.', 'gullsong', true, 'Three new markers stand on the shingle at Gullsong, facing the sea.');
    G('hs_fm5', 'local', 'free_marches', 'Driftmoor Farm grew a turnip the size of a child\'s head, and they charge a penny to see it.', 'driftmoor_farm', false, 'No giant turnip at Driftmoor Farm. It was a painted stone, the farmer says, and the man who sold the tickets is long gone.');
    G('hs_fm6', 'local', 'free_marches', 'The hangman at Gallows Hill has retired. Nobody has taken the job, and nobody is sorry.');
    G('hs_fm7', 'local', 'free_marches', 'A family at Lowmeadows took in a wolf cub. It follows the youngest girl everywhere and bites everybody else.');
    G('hs_fm8', 'local', 'free_marches', 'Every lamp on the Lamp Stairs lit itself one night last week, with nobody there to light them.', 'lamp_stairs', false, 'A stooped old lamplighter climbs the Lamp Stairs every dusk. He has heard the ghost story, and he likes it.');
    G('hs_fm9', 'local', 'free_marches', 'The Hungry Mile got its name in a famine. These days it earns it from the toll-man.');
    G('hs_fm10', 'local', 'free_marches', 'The old cellar at Carrow Tower flooded and washed up coins that nobody can read.', 'carrow_tower', true, 'At Carrow Tower they show you a coin from the cellar. The letters on it are no alphabet you know.');
    G('hs_fm11', 'local', 'free_marches', 'The reed-cutters at Heron Hide say the herons are leaving early this year. A hard winter, then.');
    G('hs_fm12', 'local', 'free_marches', 'Somebody moved the Ragged Fence a field\'s width east in the night. Two farmers are at law over it.');
    G('hs_fm13', 'local', 'free_marches', 'The Dry Culvert ran red for a day last spring. The clay, they say. They say.');
    G('hs_fm14', 'local', 'free_marches', 'There\'s a wedding at Hobb\'s Reach next week. The groom has invited his first wife, which should liven things up.');
    G('hs_fm15', 'local', 'free_marches', 'The Marchwardens are short of horses, and paying good silver for anything with four legs and a temper.');
    // --- the River Cities ---
    G('hs_rc1', 'local', 'river_cities', 'The river at Fogwater rose a hand\'s breadth overnight with no rain. The boatmen are uneasy.');
    G('hs_rc2', 'local', 'river_cities', 'A barge came into Barge Landing with a hold of pickled eels and one live crocodile.', 'barge_landing', false, 'No crocodile at Barge Landing: only a very large, very angry pike in a barrel, and a bargeman who has told the story all week.');
    G('hs_rc3', 'local', 'river_cities', 'The bell at Brassbell rings itself at the turn of the tide. The whole town sets its day by it.');
    G('hs_rc4', 'local', 'river_cities', 'The fish market on the Low Docks caught fire last week. They put it out with the fish tanks.');
    G('hs_rc5', 'local', 'river_cities', 'The brewers at Cask Hollow have a new dark ale. One cup and you sing; two and you sing well.');
    G('hs_rc6', 'local', 'river_cities', 'The clerk at Tollhouse Quay takes one coin for the toll and another for counting it.');
    G('hs_rc7', 'local', 'river_cities', 'A gold ring turned up inside a carp at a fishmonger\'s by the Grain Exchange. Three people have claimed it.');
    G('hs_rc8', 'local', 'river_cities', 'There\'s a loose plank on the Old Toll bridge that drops travellers in the river, and the toll-keeper laughs every time.', 'old_toll', true, 'There is indeed a loose plank on the Old Toll bridge. The toll-keeper watches it with interest.');
    G('hs_rc9', 'local', 'river_cities', 'The eel-catchers at Mirefen saw lights on the water at midnight, low and slow, like lanterns with no boats under them.', 'mirefen', false, 'At Mirefen the eel-catchers shrug: marsh-gas burns on still nights, and the young ones still believe in ghosts.');
    G('hs_rc10', 'local', 'river_cities', 'The Gilded Ferry has raised its fare again. It pays for the gilding, they say.');
    G('hs_rc11', 'local', 'river_cities', 'Silt Wharf sinks a finger\'s width a year. The oldest warehouse already has a door under water.', 'silt_wharf', true, 'At Silt Wharf the oldest warehouse door is half under the river, just as they said.');
    G('hs_rc12', 'local', 'river_cities', 'The Weighhouse caught a merchant with a hollow weight. They filled it with lead and hung it round his neck for a day.');
    G('hs_rc13', 'local', 'river_cities', 'The lock-keeper\'s daughter at Canalgate swims the whole canal every midsummer. Nobody has beaten her yet.');
    G('hs_rc14', 'local', 'river_cities', 'Bargeman\'s Cairn gets a new stone each time a bargeman drowns. It has grown a lot this year.');
    G('hs_rc15', 'local', 'river_cities', 'A hermit on Greycrown Peak trades honey for news. The news must be fresh. The honey always is.', 'greycrown_peak', false, 'No hermit on Greycrown Peak: only a hive in a split rock, and a very good view.');
    // --- Vol'Dun ---
    G('hs_vd1', 'local', 'voldun', 'The fires on the Pyre Field burned green last month. The Synod sent three clerks to write it down.', 'pyre_field', true, 'The ash on the Pyre Field still has a green tinge where the last fire burned.');
    G('hs_vd2', 'local', 'voldun', 'A girl at Arch Mile was born with copper-colored eyes. Her grandmother calls it luck. The Synod calls it a note in a book.');
    G('hs_vd3', 'local', 'voldun', 'One step on the Long Stair hums when you stand on it. Nobody knows which one.', 'long_stair', false, 'You climb the whole Long Stair, and not one step hums. A child at the top hums for you, helpfully.');
    G('hs_vd4', 'local', 'voldun', 'The Blackstone Archive is buying old letters, any letters at all. They pay by the pound.');
    G('hs_vd5', 'local', 'voldun', 'The smiths at Cinder Gate sell a horseshoe that never wears out. They charge for it, mind.');
    G('hs_vd6', 'local', 'voldun', 'Lamplighter\'s Rest keeps a book of wishes, and every guest writes one. The old ones have come true, they say.');
    G('hs_vd7', 'local', 'voldun', 'A wild spell at Ash Court turned a pond to glass. The children skate on it all summer.', 'ash_court', true, 'At Ash Court the little pond is a sheet of smoky glass, scuffed by children\'s boots.');
    G('hs_vd8', 'local', 'voldun', 'The farmers on the Harvest Road burn their scarecrows when the harvest is in, so nothing stays the winter in them.');
    G('hs_vd9', 'local', 'voldun', 'Somebody chipped a wardstone at Wardstone Green last spring. The whole street was fined, and the stone was mended in a day.');
    G('hs_vd10', 'local', 'voldun', 'The monks of Reliquary Hill are selling a saint\'s finger. They have sold four so far.');
    G('hs_vd11', 'local', 'voldun', 'A rose in the Synod Gardens smells of iron. They say it feeds on something buried there.', 'synod_gardens', false, 'The iron-scented rose at Synod Gardens is real. The gardeners feed it rusty nails, and laugh at the rest.');
    G('hs_vd12', 'local', 'voldun', 'The great window at Sunwheel Chapel cracked in the frost. A glazier is coming from Gildhaven at a ruinous price.');
    G('hs_vd13', 'local', 'voldun', 'The ferryman at Greenway Ford won\'t cross after dark, and he won\'t say why.');
    G('hs_vd14', 'local', 'voldun', 'Scriptorium Row has run out of red ink. The clerks are using beetroot, and the corrections come out pink.');
    G('hs_vd15', 'local', 'voldun', 'The candle at Pale Vigil has burned for a hundred years. They light a new one from the old every dawn, which is cheating, but nobody says so.');
    // --- the other races' lands, as humans tell it ---
    G('hs_ab1', 'abroad', null, 'The dwarves of the Frostpeaks never see the sun. They go pale and blind, and tell the time by the taste of the air.', 'deepdelve', false, 'The dwarves of Deepdelve take the sun on their gate-terraces every day, and find the story very funny.');
    G('hs_ab2', 'abroad', null, 'Dwarven ale is brewed with stone. Real stone. You have to chew it.', 'kettle_stair', false, 'At Kettle Stair the brewers explain: the ale is brewed in stone vats. Nobody chews anything.');
    G('hs_ab3', 'abroad', null, 'The Gilded Anvil will forge you a blade that never dulls, if you pay its weight in gold.');
    G('hs_ab4', 'abroad', null, 'The dwarves keep a debt-book older than the realm. Every human king\'s name is in it somewhere.');
    G('hs_ab5', 'abroad', null, 'In the Silvan Thicket the trees move at night. Travellers fall asleep in one place and wake in another.', 'whispering_glade', false, 'The trees of Whispering Glade stay where they are. The paths, the elves admit, sometimes do not.');
    G('hs_ab6', 'abroad', null, 'Elves eat no meat, and they say we smell of it.');
    G('hs_ab7', 'abroad', null, 'The Canopy Wardens can hear a woodcutter\'s axe a day\'s walk away, and they come.', 'felled_grove', true, 'At Felled Grove every old stump has an arrow-mark cut beside it. The Wardens came, right enough.');
    G('hs_ab8', 'abroad', null, 'An elf\'s promise holds for a hundred years. Ask one for anything shorter and they take offence.');
    G('hs_ab9', 'abroad', null, 'The orcs of the Rusted Wastes eat iron filings for strength. That\'s why their teeth are red.', 'copperfield', false, 'The orcs at Copperfield chew a red root against the cold, and laugh at the iron story.');
    G('hs_ab10', 'abroad', null, 'The Blood-Iron Legion counts a warrior\'s worth in scars. An orc with none may not speak at the fire.');
    G('hs_ab11', 'abroad', null, 'The Ash-Speakers read the future in burnt bones. They read ours once, and wouldn\'t say what they saw.');
    G('hs_ab12', 'abroad', null, 'There\'s a market out in the Wastes where you can buy anything, even a new name.', 'stilt_market', true, 'At the Dust Market you are offered a new name twice before you reach the well.');
    G('hs_ab13', 'abroad', null, 'The goblins of the Mirewood blow things up for fun. On feast days they blow up bigger things.');
    G('hs_ab14', 'abroad', null, 'The Bilge-Rat Cartel will smuggle anything out of anywhere. They once smuggled out a church bell, still ringing.');
    G('hs_ab15', 'abroad', null, 'The Mire-Born sleep in the mud and breathe under water. Their children are born knowing how to swim.');
    G('hs_ab16', 'abroad', null, 'There\'s a shrine in the Mirewood that swallows whatever you offer it: gold, boots, once a whole cart.', 'sinkhole_shrine', true, 'The Sinkhole Shrine is a black pool ringed with offerings. You watch a boot sink without a ripple.');
    G('hs_ab17', 'abroad', null, 'Up in the Spinepeaks stands a tower of white stone with no door, the Ivory Spire. Nobody has ever seen anyone go in.', 'stormbreak_hold', false, 'The Ivory Spire has a door, a great one, and a doorkeeper who asks your business very politely.');
    G('hs_ab18', 'abroad', null, 'Beyond the Spinepeaks the snow never melts, and the rivers freeze from the bottom up.');
    G('hs_ab19', 'abroad', null, 'Nothing lives in the Scorched Desolation, except the things that do, and you don\'t want to meet those.');
    G('hs_ab20', 'abroad', null, 'Every race in the world has a story about how the old king fell. Every one of them blames somebody else.');
    // --- old tales and the old king ---
    G('hs_tl1', 'tale', null, 'The old king kept a hound that could smell a lie. When the king died, the hound walked into the river and was never seen again.');
    G('hs_tl2', 'tale', null, 'In the old king\'s day a coin with his face on it bought a loaf anywhere in the realm. Now every lord mints his own, and none of them buys bread.');
    G('hs_tl3', 'tale', null, 'The old roads were laid by the old king\'s own hand, a stone a day for forty years. Or so the grandmothers say.');
    G('hs_tl4', 'tale', null, 'At Marrow Ford the river ran so red the fish came up dead for a mile. On the anniversary you can still hear the horns.');
    G('hs_tl5', 'tale', null, 'Oath Cairn was built by soldiers who swore never to break ranks. Every stone is a man who kept his word.', 'oath_cairn', true, 'Every stone of Oath Cairn has a name scratched in it. Some are very old. Some are not.');
    G('hs_tl6', 'tale', null, 'Never whistle on a bridge after dark, or the river will think you\'re calling it.');
    G('hs_tl7', 'tale', null, 'If a crow sits on your roof three days running, somebody in the house will be rich, or dead. The crow doesn\'t say which.');
    G('hs_tl8', 'tale', null, 'The first Synod scribe wrote down the first spell, and the ink caught fire. That\'s why they still write in chalk first.');
    G('hs_tl9', 'tale', null, 'The lights in the fens are the lanterns of drowned tax collectors, still looking for the last payment.');
    G('hs_tl10', 'tale', null, 'The Crown\'s first sword was forged from the chain of the first prisoner it set free. Or so the Crown says.');
    G('hs_tl11', 'tale', null, 'A giant is buried under the Muster Field. That\'s why the grass grows in the shape of a man.', 'muster_field', false, 'The grass on the Muster Field grows in the shape of whatever last trampled it. Today, a cart.');
    G('hs_tl12', 'tale', null, 'Never take the last cup in a tavern. It belongs to whoever walks in next, and you may not want to owe them.');
    G('hs_tl13', 'tale', null, 'Once a year the dead of Gallows Hill come down to the village to drink. The tavern leaves its door open, just in case.');
    G('hs_tl14', 'tale', null, 'On still nights the bells of the Sunken Cloister ring under the earth.');
    G('hs_tl15', 'tale', null, 'There was a queen before the old king, and her name was struck from every book. The Synod keeps the only copy.');
    G('hs_tl16', 'tale', null, 'A wolf that walks into a village by daylight is a man under a curse. Feed it, and it\'ll remember you.');
    G('hs_tl17', 'tale', null, 'The Golden Reach got its name from wheat so rich the reapers wept to cut it. Then the Syndicate bought it.', 'golden_reach', true, 'The fields of the Golden Reach shine at evening, and a Syndicate tally-post stands at every gate.');
    G('hs_tl18', 'tale', null, 'A baby born in a thunderstorm grows up to be a mage or a sailor. Either way, the Synod comes asking.');
    G('hs_tl19', 'tale', null, 'Seven bridges in the realm were built by one mason, who never crossed a single one of them.');
    G('hs_tl20', 'tale', null, 'The old king sleeps with one eye open, wherever he lies, and the day it closes the realm will have a new king.');

    // stories and leader stories are rumours: unverified until a visit or the keeper settles them
    { const rs0 = C.rumourState; C.rumourState = function (st, id) { const e = C.LORE[id]; if (!e || !e.talk) return rs0.apply(this, arguments); if (e.truth === undefined) return null;
        const d = st.world.dossier || {}, r = (d.resolved || {})[id]; return r === 'false' ? 'false' : r === 'true' ? 'confirmed' : 'unverified'; }; }

    // ---- where a faction is, from where you stand ----
    function hops(from) { const d = { [from]: 0 }, q = [from]; while (q.length) { const x = q.shift(); Object.keys((C.NODES[x] || {}).links || {}).forEach(y => { if (d[y] === undefined && C.NODES[y]) { d[y] = d[x] + 1; q.push(y); } }); } return d; }
    const known = (st, k) => !C.NODES[k].hidden || !!st.world.flags['reveal_' + k];
    C.talkDir = function (from, to) { const a = C.NODES[from].pos, b = C.NODES[to].pos; if (!a || !b) return null; const dx = b[0] - a[0], dy = b[1] - a[1]; if (Math.hypot(dx, dy) < 0.02) return null;
      const ang = Math.atan2(dx, -dy), i = Math.round(ang / (Math.PI / 4)); return C.TALK.dirs[(i + 8) % 8]; };
    const far = n => n <= 1 ? 'just down the road' : n <= 3 ? 'not far' : n <= 6 ? 'a good walk' : 'a long way';
    const held = (st, f) => Object.keys(C.NODES).filter(k => C.ownerOf(st, k) === f && known(st, k));
    const seatOf = (st, f) => held(st, f).find(k => C.NODES[k].capital === f) || null;
    C.talkFactions = function (st) {
      const fallen = f => C.fallen ? C.fallen(st, f) : false, out = C.TALK.factions.filter(f => D.factions[f] && !fallen(f));
      if (C.union && C.union(st) && D.factions.realm) out.push('realm'); return out;
    };
    C.talkWhere = function (st, at, f) {
      const mine = held(st, f); if (!mine.length) return null;
      const d = hops(at), seat = seatOf(st, f), Fn = the(f), F = cap(Fn), s = f + '|' + at;
      const near = mine.filter(k => d[k] !== undefined && k !== at).sort((a, b) => d[a] - d[b] || (a < b ? -1 : 1))[0];
      const there = k => { const dir = C.talkDir(at, k); return far(d[k]) + (dir ? ', ' + dir + ' of here' : ''); };
      const out = [];
      if (seat === at) out.push(pick(['This is ' + Fn + '\'s own seat, friend. Mind what you say about them in here.', 'You are drinking in the heart of ' + land(f) + '. Half this room takes their pay.'], s));
      else if (C.ownerOf(st, at) === f) out.push('You are in ' + land(f) + ' already.' + (seat && d[seat] !== undefined ? ' Their seat is ' + nm(seat) + ', ' + there(seat) + '.' : ''));
      else if (seat && d[seat] !== undefined) out.push(pick([F + ' sit at ' + nm(seat) + '. That is ' + there(seat) + '.', 'If you want ' + Fn + ', go to ' + nm(seat) + ', ' + there(seat) + '.'], s));
      else if (!seat) out.push(F + ' have no seat to speak of these days.');
      if (near && near !== seat && C.ownerOf(st, at) !== f) out.push('The nearest of theirs is ' + nm(near) + ', ' + there(near) + '.');
      // a border: one of theirs next to a place another faction holds, the nearest to here
      const edges = []; mine.forEach(k => Object.keys(C.NODES[k].links || {}).forEach(y => { const g = C.NODES[y] && known(st, y) && C.factionOwner ? C.factionOwner(st, y) : null; if (g && g !== f && D.factions[g]) edges.push([k, y, g]); }));
      edges.sort((a, b) => ((d[a[0]] === undefined ? 99 : d[a[0]]) - (d[b[0]] === undefined ? 99 : d[b[0]])) || (a[0] + a[1] < b[0] + b[1] ? -1 : 1));
      // where most of their places are
      const ar = {}; mine.forEach(k => { const a = C.areaOf ? C.areaOf(k) : null; if (a && C.AREAS && C.AREAS[a]) ar[a] = (ar[a] || 0) + 1; }); const top = Object.keys(ar).sort((a, b) => ar[b] - ar[a] || (a < b ? -1 : 1));
      const extra = [];
      if (edges.length) { const [a, b, g] = edges[0]; extra.push('Their ground stops at ' + nm(a) + '. Past that, at ' + nm(b) + ', it is ' + land(g) + '.'); }
      if (top.length) extra.push(F + ' hold most of their places in ' + C.AREAS[top[0]].name + (top[1] ? ', and some in ' + C.AREAS[top[1]].name : '') + '.');
      if (extra.length) out.push(pick(extra, s + '|x'));
      return out.join(' ');
    };

    // ---- wars and allies, from the live world ----
    const gone = (st, f) => !!(C.fallen && C.fallen(st, f));
    const whileW = n => n < 15 ? 'only lately' : n < 60 ? 'a while now' : 'a long time now';
    C.talkAtWar = (st, f) => !!(C.relEnemies && st.world.rel && C.relEnemies(st, f).some(g => !gone(st, g)));
    C.talkTies = function (st, at, f) {
      if (!C.relEnemies) return null; const r = st.world.rel || { wars: {}, allies: {}, truce: {} };
      const day = st.world.day || 0, F = cap(the(f)), Fn = the(f), s = f + '|' + at + '|ties', pk = (a, b) => a < b ? a + '|' + b : b + '|' + a;
      const atk = st.world.atk || {}, ledger = (atk.ledger || []).filter(e => day - e.d < 60), out = [];
      const enemies = (st.world.rel ? C.relEnemies(st, f) : []).filter(g => !gone(st, g) && D.factions[g]).sort((a, b) => (r.wars[pk(f, b)].since - r.wars[pk(f, a)].since) || (a < b ? -1 : 1));
      enemies.slice(0, 2).forEach((g, i) => { const w = r.wars[pk(f, g)], G = the(g), long = whileW(day - w.since);
        let t = i === 0 ? pick([F + ' are at war with ' + G + ', and have been ' + long + '.', 'It is war between ' + Fn + ' and ' + G + ', ' + long + '.'], s + g) : 'They are fighting ' + G + ' as well.';
        t += ' ' + (w.by === f ? 'They started it.' : cap(G) + ' started it.');
        const took = ledger.filter(e => e.k === 'took' && e.by === f && e.on === g), lost = ledger.filter(e => e.k === 'took' && e.by === g && e.on === f);
        const placeOf = (by, on) => (atk.list || []).find(a => a.by === by && a.on === on && C.NODES[a.target] && known(st, a.target));
        if (took.length > lost.length) t += ' It is going their way: they have taken ' + (took.length === 1 ? 'a place' : 'places') + ' off ' + G + ' lately.';
        else if (lost.length > took.length) t += ' It is going badly for them: ' + G + ' have taken ' + (lost.length === 1 ? 'a place' : 'places') + ' off them lately.';
        const siege = placeOf(g, f) || placeOf(f, g);
        if (siege) { const mine = siege.by === f, where = nm(siege.target);
          t += siege.stage > 0 ? ' ' + where + ' is under siege' + (mine ? ', and it is ' + Fn + ' outside the walls.' : ', with ' + G + ' outside the walls.')
            : ' ' + (mine ? cap(Fn) : cap(G)) + ' have an army on the road to ' + where + '.'; }
        if (C.talking && C.talking(st, f, g)) t += ' There is talk of terms.';
        out.push(t); });
      const ally = r.allies[f]; if (ally && !gone(st, ally) && D.factions[ally]) out.push(pick([F + ' stand with ' + the(ally) + '. Cross one and you answer to both.', cap(Fn) + ' and ' + the(ally) + ' are sworn friends these days.'], s + 'a'));
      Object.entries(r.truce || {}).filter(([k, d]) => d > day && k.split('|').includes(f)).forEach(([k]) => { const g = k.split('|').find(x => x !== f); if (!gone(st, g) && D.factions[g] && out.length < 3) out.push(cap(Fn) + ' and ' + the(g) + ' signed a truce not long ago. It holds, for now.'); });
      if (!enemies.length && C.relValue) { const sour = C.talkFactions(st).filter(g => g !== f && g !== ally && C.relValue(st, f, g) <= -0.4 && !((r.truce || {})[pk(f, g)] > day)).sort((a, b) => C.relValue(st, f, a) - C.relValue(st, f, b) || (a < b ? -1 : 1));
        if (sour.length) out.push('There is no love lost between ' + Fn + ' and ' + the(sour[0]) + '. Nobody has drawn a sword yet, but people are waiting for it.'); }
      if (!out.length) out.push(F + ' are at war with nobody just now' + (ally ? '.' : ', and have no friends to speak of either.'));
      return out.join(' ');
    };

    // ---- a visit's talk ----
    const ww = st => { const t = st.world.tvTalk || (st.world.tvTalk = { where: {} }); t.where = t.where || {}; t.ties = t.ties || {}; return t; };
    const LIVE = { where: (st, at, f) => C.talkWhere(st, at, f), ties: (st, at, f) => C.talkTies(st, at, f) };
    const LKIND = { leader: 'figure', ideal: 'ideal', story: 'story', custom: 'custom', view: 'view' };
    const gw = st => st.world.tvGen || (st.world.tvGen = { heard: {}, noted: {} });
    const regionOf = k => (C.NODES[k] || {}).region;
    // general rumours that can be told here: unheard, local ones only in their own area, none about this very place or this race's own land
    C.hearsayAt = function (st, at) { const h = (st.world.tvGen || {}).heard || {}, area = C.areaOf ? C.areaOf(at) : null;
      return C.HEARSAY.filter(e => !h[e.id] && e.visit !== at && (e.kind !== 'local' || e.area === area) && !(e.kind === 'abroad' && e.visit && regionOf(e.visit) === regionOf(at))); };
    C.talkAt = function (st, at) {
      if ((hsh(C.tavernLuck(st) + at + '|talk|' + st.world.day + '|' + (st.world.tvCount || 0)) % 100) >= C.TALK.chance) return null;
      const got = (st.world.dossier || {}).got || {}, own = C.ownerOf(st, at), opts = [];
      C.talkFactions(st).forEach(f => { const fw = (f === own ? 3 : 1) + (S.isMet && S.isMet(st, f) ? 1 : 0);
        Object.entries(C.TALK.weights).forEach(([k, w]) => {
          if (LIVE[k]) { const t = LIVE[k](st, at, f), l = ((st.world.tvTalk || {})[k] || {})[f] || []; if (k === 'ties' && C.talkAtWar(st, f)) w *= C.TALK.tiesAtWar;
            if (t && !l.some(e => e.text === t)) opts.push({ f, k, w: w * fw, t }); return; }
          const fresh = Object.values(C.LORE).filter(e => e.talk && e.faction === f && e.kind === LKIND[k] && !got[e.id]); if (fresh.length) opts.push({ f, k, w: w * fw, fresh }); }); });
      const hs = C.hearsayAt(st, at), who = pick((C.TV_PEOPLE[C.areaOf ? C.areaOf(at) : ''] || []).concat(C.TV_PEOPLE.any), at + '|tkwho|' + st.world.day);
      if (hs.length && (!opts.length || hsh(C.tavernLuck(st) + at + '|tkgen|' + st.world.day) % 100 < C.TALK.hearsay)) {
        const kw = C.TALK.hearsayWeights, kinds = Object.keys(kw).filter(k => hs.some(e => e.kind === k)), kt = kinds.reduce((s, k) => s + kw[k], 0);
        let y = hsh(C.tavernLuck(st) + at + '|tkgk|' + st.world.day) % kt, kind = kinds[0]; for (const k of kinds) { y -= kw[k]; if (y < 0) { kind = k; break; } }
        const pool = hs.filter(e => e.kind === kind), e = pool[hsh(C.tavernLuck(st) + at + '|tkg|' + st.world.day) % pool.length]; gw(st).heard[e.id] = st.world.day;
        return { who, faction: null, kind: 'hearsay', sub: e.kind, id: e.id, text: e.text, saved: false, rumour: false,
          narr: pick(['Somebody laughs.', 'A few heads nod.', 'The talk moves on.', 'Nobody can swear to it.', 'Somebody says they heard it different.', 'The room has heard stranger.'], at + '|tkn|' + st.world.day) };
      }
      if (!opts.length) return null;
      const tot = opts.reduce((s, o) => s + o.w, 0); let x = hsh(C.tavernLuck(st) + at + '|tkpick|' + st.world.day) % tot, o = opts[0]; for (const p of opts) { x -= p.w; if (x < 0) { o = p; break; } }
      const out = { who, faction: o.f, kind: o.k };
      if (LIVE[o.k]) { out.text = o.t; const list = ww(st)[o.k][o.f] = ww(st)[o.k][o.f] || [];
        list.push({ day: st.world.day, at, text: out.text }); while (list.length > C.TALK.keep) list.shift(); out.saved = true; }
      else { const e = o.fresh.sort((a, b) => (a.id < b.id ? -1 : 1))[hsh(C.tavernLuck(st) + at + '|tkl|' + st.world.day) % o.fresh.length]; out.text = e.text; out.id = e.id;
        out.saved = C.learn(st, e.id, 'Heard at ' + nm(at)).ok; out.rumour = e.truth !== undefined; }
      out.narr = out.rumour ? pick(['Whether it is true is another matter. Somebody there would know.', 'Half the room nods. The other half looks at its cups.', 'It sounds like a story that has been told more than once.'], at + '|tkn|' + st.world.day)
        : pick(['Nobody argues.', 'A few heads nod.', 'The talk moves on.'], at + '|tkn|' + st.world.day);
      return out;
    };

    // ---- wrappers ----
    { const tv0 = C.tavernVisit; C.tavernVisit = function (st, id) { const r = tv0.apply(this, arguments); if (!r || !r.ok) return r; const t = C.talkAt(st, id); if (t) r.talk = t; return r; }; }
    // the first arrival at a place a general rumour named: a short note on how it really is (queued with the dossier news, so it shows as a toast)
    { const l0 = C.lore; C.lore = function (st, ev) { const r = l0.apply(this, arguments);
        if (typeof ev === 'string' && ev.startsWith('visit:') && st.world.tvGen) { const at = ev.slice(6), g = st.world.tvGen;
          C.HEARSAY.forEach(e => { if (e.visit === at && g.heard[e.id] && !g.noted[e.id]) { g.noted[e.id] = st.world.day || 1; (g.notes = g.notes || []).push(e.id); } }); }
        return r; }; }
    { const n0 = C.takeLoreNews; C.takeLoreNews = function (st) { const g = st.world.tvGen, ids = (g && g.notes) || []; if (g) g.notes = [];
        const pre = ids.map(id => C.HEARSAY.find(e => e.id === id)).filter(Boolean).map(e => ({ kind: 'hearsay', id: e.id, truth: e.truth, text: e.note }));
        return pre.concat(n0.apply(this, arguments)); }; }
    const heardLive = (st, k, f) => ((st.world.tvTalk || {})[k] || {})[f] || [];
    { const d0 = C.dossier; C.dossier = function (st, f) { const base = d0.apply(this, arguments);
        return base.concat(...Object.keys(LIVE).map(k => heardLive(st, k, f).map((e, i) => ({ id: k + '_' + i, kind: k, depth: 0, text: e.text, src: 'Heard at ' + nm(e.at), day: e.day, stage: 0, state: null, falseText: null })))); }; }
    if (C.dossierCount) { const dc0 = C.dossierCount; C.dossierCount = function (st, f) { return dc0.apply(this, arguments) + Object.keys(LIVE).reduce((n, k) => n + heardLive(st, k, f).length, 0); }; }
    { const rp0 = S.repair; S.repair = function () {
        const r = rp0.apply(this, arguments), st = r && r.state; if (!st || !st.world || st.world.tvTalk === undefined) return r; const w = st.world;
        if (!w.tvTalk || typeof w.tvTalk !== 'object') w.tvTalk = {};
        Object.keys(LIVE).forEach(k => { const T = w.tvTalk[k] = (w.tvTalk[k] && typeof w.tvTalk[k] === 'object') ? w.tvTalk[k] : {};
          Object.keys(T).forEach(f => { const l = T[f]; if (!D.factions[f] || !Array.isArray(l)) { delete T[f]; return; }
            T[f] = l.filter(e => e && typeof e.text === 'string' && C.NODES[e.at]).slice(-C.TALK.keep); }); });
        return r; }; }
    { const rp1 = S.repair; S.repair = function () {
        const r = rp1.apply(this, arguments), st = r && r.state; if (!st || !st.world || st.world.tvGen === undefined) return r; const w = st.world;
        if (!w.tvGen || typeof w.tvGen !== 'object') w.tvGen = {}; const ids = new Set(C.HEARSAY.map(e => e.id));
        ['heard', 'noted'].forEach(k => { const o = w.tvGen[k]; w.tvGen[k] = {}; if (o && typeof o === 'object') Object.keys(o).forEach(id => { if (ids.has(id) && typeof o[id] === 'number') w.tvGen[k][id] = o[id]; }); });
        w.tvGen.notes = Array.isArray(w.tvGen.notes) ? w.tvGen.notes.filter(id => ids.has(id)) : [];
        return r; }; }

    C.validateTalk = function () {
      const p = [], by = {};
      Object.values(C.LORE).filter(e => e.talk).forEach(e => {
        if (!C.TALK.factions.includes(e.faction)) p.push('talk ' + e.id + ': not a human faction'); if (!['ideal', 'figure', 'story', 'custom', 'view'].includes(e.kind)) p.push('talk ' + e.id + ': bad kind');
        if (e.truth !== undefined && (!e.follow || !C.NODES[e.follow.visit] || C.NODES[e.follow.visit].hidden)) p.push('talk ' + e.id + ': needs a visit that settles it');
        if (e.truth === false && !e.falseText) p.push('talk ' + e.id + ': a false story needs what is really so');
        if (e.kind === 'story' && e.truth === undefined) p.push('talk ' + e.id + ': a story must be true or false');
        if (C.RETIRED && e.follow && C.RETIRED.includes && C.RETIRED.includes(e.follow.visit)) p.push('talk ' + e.id + ': retired place');
        (by[e.faction] = by[e.faction] || {})[e.kind] = ((by[e.faction] || {})[e.kind] || 0) + 1; });
      C.TALK.factions.forEach(f => { const b = by[f] || {}; if (!D.factions[f]) p.push('talk: unknown faction ' + f);
        ['ideal', 'figure', 'story'].forEach(k => { if (!b[k]) p.push('talk ' + f + ': no ' + k); });
        const n = Object.values(b).reduce((x, y) => x + y, 0); if (n < 25) p.push('talk ' + f + ': only ' + n + ' lines');
        const st = Object.values(C.LORE).filter(e => e.talk && e.faction === f && e.kind === 'story'); if (!st.some(e => e.truth) || !st.some(e => e.truth === false)) p.push('talk ' + f + ': stories need both true and false'); });
      const seen = new Set(); C.HEARSAY.forEach(e => {
        if (seen.has(e.id)) p.push('hearsay ' + e.id + ': twice'); seen.add(e.id);
        if (!['local', 'abroad', 'tale'].includes(e.kind)) p.push('hearsay ' + e.id + ': bad kind');
        if (e.kind === 'local' && !(C.AREAS && C.AREAS[e.area])) p.push('hearsay ' + e.id + ': bad area');
        if (e.visit && (!C.NODES[e.visit] || C.NODES[e.visit].hidden || typeof e.truth !== 'boolean' || !e.note)) p.push('hearsay ' + e.id + ': a placed rumour needs a real place, true or false, and a note');
        if (e.kind === 'local' && e.visit && C.areaOf && C.areaOf(e.visit) !== e.area) p.push('hearsay ' + e.id + ': place outside its area'); });
      if (C.HEARSAY.length < 100) p.push('hearsay: only ' + C.HEARSAY.length);
      return p;
    };
    return true;
  }
  if (!go()) { let n = 0; (function wait() { if (go()) return; if (++n < 400 && typeof setTimeout === 'function') setTimeout(wait, 25); })(); }
})();
