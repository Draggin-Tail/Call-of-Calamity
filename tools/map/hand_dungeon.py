"""Hand-drawn dungeon floors (dgm_<dungeon>_<floor>). Format and checks: handlib.py; rules: design/battle_map_rules.md.
Boss floors (the last floor of each dungeon) have a throne (j), altar (a), vat (u) or obelisk (o) with the leader's spawn (L) beside it.
Written out from the pass 2 sources on 2026-11-29 (map pass 3, phase 1)."""
from handlib import M

M('dgm_rat_run_warren_3', "The Rat King's den", 'cave', [
    '##33333##### | ##cjc.c#####',
    '#333333333## | #EELEE..c.##',
    '#3333333322# | #.EEE.b....#',
    '#1122221111# | #........c.#',
    '##111111#11# | ##.c....#..#',
    '#1100011#00# | #..ww...#..#',
    '000000011000 | .........c..',
    '#00011000000 | #...........',
    '#11111100000 | #.c....b....',
    '##1111111100 | ##.........c',
    '##111111110# | ##.PPPP....#',
    '###11111111# | ###.PPPP...#',
], dungeon=True, note='Boss: the Rat King sits on a junk throne atop a mound of loot (3); a rat run loops round the east side of the den.')

M('dgm_old_toll_cellars_3', 'The strongbox vault', 'ruins', [
    '222222222222 | ............',
    '200000000002 | .hhhhhhhhhh.',
    '203333333302 | .h.EEaEE..h.',
    '203333333332 | .h.ELcEE....',
    '203333333302 | .h........h.',
    '200003000002 | .hhhh.hhhhh.',
    '111112211222 | ..........b.',
    '111111111111 | .c....b.....',
    '000011110000 | ............',
    '000000000000 | ..c......c..',
    '000000000000 | ...PPPP.....',
    '000000000000 | ...PPPP...c.',
], dungeon=True, note='Boss: a walled strongroom (3) with one heavy doorway; the keeper stands by the strongbox and the tally altar. A breach in the east wall is the second way in.')

M('dgm_thistledown_well_3', 'The wellhead', 'cave', [
    '444444444444 | b..f.LE.f..b',
    '444444444444 | ...EEEEEE...',
    '444444444444 | .k........k.',
    '#4444444444# | #..........#',
    '###33##33### | ###..##..###',
    '###22##22### | ###..##..###',
    '###11##11### | ###..##..###',
    '###00##00### | ###..##..###',
    '#0000000000# | #.w......w.#',
    '000000000000 | .....w......',
    '000000000000 | ..b.PPPP....',
    '#0000000000# | #...PPPP..b#',
], dungeon=True, note='Boss: the well shaft drops through the middle of the floor; two narrow stairs climb either side of it to the wellhead landing (4).')

M('dgm_frozen_falls_cave_3', 'The frozen throne', 'snow', [
    '666666666666 | i..E.jL.E..i',
    '666666666666 | ....EEEEE..i',
    '666666666666 | .i........i.',
    '3333#55#4444 | ....#..#...i',
    '3333#4444444 | ..i.#.......',
    '3333333#4444 | .......#....',
    '2221#22#4444 | ...b#..#.i..',
    '1110#11#1000 | ....#..#....',
    '000000000000 | ..w......w..',
    '000000000000 | .i...w......',
    '000000000000 | ....PPPP..i.',
    '000000000000 | i...PPPP....',
], dungeon=True, note='Boss: an ice throne at the head of a frozen waterfall. The fall itself is the stair (5 to 1); a west shelf (3) climbs from the pool, an east balcony (4) hangs off the fall.')

M('dgm_drowned_idol_depths_3', "The idol's heart", 'swamp', [
    '111111111111 | r......r...r',
    '000012210000 | wwww....wwww',
    '000033330000 | wwww.EE.wwww',
    '000334433000 | www.Eo.E.www',
    '000333333000 | www.ELEE.www',
    '000033330000 | wwww....wwww',
    '000002200000 | wwwww..wwwww',
    '000001100000 | wwwww..wwwww',
    '111111111111 | r....b....r.',
    '111111111111 | ..r.......r.',
    '111111111111 | ....PPPP....',
    '111111111111 | r...PPPP..r.',
], dungeon=True, note='Boss: the idol stands on a stepped island (4) in black water, reached by one causeway from each shore.')

M('dgm_sunken_cloister_crypt_3', 'The last hymn', 'crypt', [
    '44444444444444 | p..f..pap..f.p',
    '44444444444444 | ...E.ELEE.E...',
    '44444444444444 | ....E....E....',
    '33222222222233 | ..............',
    '22200000000222 | .p..g.g.g.g.p.',
    '22210000000222 | ..............',
    '22200000000222 | .p..g.g.g.g.p.',
    '222000##000222 | ......##......',
    '222000##001222 | .p....##....p.',
    '22200000000222 | ....g.g.g.g...',
    '22200000000222 | .p..........p.',
    '11100000000111 | ..............',
    '00000000000000 | .....PPPP.....',
    '00000000000000 | g....PPPP....g',
], dungeon=True, note='Boss: the choir loft (4) with its altar spans the north end, reached only by the two corner stairs; the nave below is sunken between raised aisles (2).')

M('dgm_silt_wharf_undercroft_3', 'The sub-ledger', 'ruins', [
    '333333333333 | c.c.cjc.c.c.',
    '333333333333 | ...EELEE....',
    '333333333333 | ..E..E...E..',
    '322111111223 | ............',
    '100000000001 | .wwww..wwww.',
    '101111111101 | .w........w.',
    '100000000001 | .ww.wwww.ww.',
    '111111111111 | ..c.....c...',
    '000000000000 | ww..wwww..ww',
    '111111111111 | ............',
    '111111111111 | ..PPPP......',
    '111111111111 | ..PPPP...c..',
], dungeon=True, note="Boss: the clerks' gallery (3) of desks and the ledger-keeper's chair overlook a flooded counting floor crossed by narrow walks.")

M('dgm_applecourt_cellars_3', "The lord's chamber", 'ruins', [
    '#3333333333# | #.f.cjc.f..#',
    '#3333333333# | #..ELEEE...#',
    '#3333333333# | #.E.E..E...#',
    '3#112222111# | .#g.......g#',
    '2#111111111# | .#..p...p..#',
    '2#000000000# | .#g.......g#',
    '1#000000000# | .#..p...p..#',
    '1#000000000# | .#g.......g#',
    '0#000000000# | .#..p...p..#',
    '00000000000# | ...........#',
    '#0000000000# | #...PPPP...#',
    '#0000000000# | #..PPPP....#',
], dungeon=True, note="Boss: a long hall of coffins up to the lord's throne on its dais (3). A servants' passage behind the west wall climbs to the dais flank.")

M('dgm_skull_quarry_pits_4', 'The heart of the quarry', 'quarry', [
    '666666666666 | .f..PPPP....',
    '666666666666 | ....PPPP..x.',
    '666666666666 | .x..........',
    '666656666666 | ............',
    '666644444566 | ............',
    '666422224666 | ............',
    '666420001466 | ...x.EEE..b.',
    '663200002466 | ....EaLE....',
    '666120002466 | .....EE..x..',
    '666422223666 | ...........f',
    '666644444566 | x...........',
    '666666666666 | ..b........x',
], dungeon=True, note='Boss: the quarry bottoms out in a pit; the thing that digs back waits by a bone altar on the floor (0). The party comes in at the rim (6) and must go down three sheer tiers, one ramp at a time.')

M('dgm_oathstone_crypt_4', 'The first oath', 'crypt', [
    '22222222222222 | g.g.g.gg.g.g.g',
    '22222222222222 | ..............',
    '22000030000022 | .p..........p.',
    '22004444440022 | ....EEEEEE....',
    '22004444440022 | .....Lo.E.....',
    '22004444440022 | .p..........p.',
    '22004444440022 | ..............',
    '22000333300022 | ..............',
    '22000222200022 | .p..........p.',
    '11000111100011 | ..............',
    '00000000000000 | ..g........g..',
    '00000000000000 | ..............',
    '00000000000000 | .....PPPP.....',
    '00000000000000 | g....PPPP....g',
], dungeon=True, note='Boss: the Oathstone stands on a sheer dais (4) in the middle of the crypt: a broad stair in front, a narrow one behind from the gallery of names (2).')

M('dgm_kings_barrow_depths_4', 'The old king', 'crypt', [
    '111133333111 | ............',
    '111333333111 | .p........p.',
    '111335553311 | .....jg.....',
    '113355553311 | .....f......',
    '111335553311 | ............',
    '111334333111 | p...E.EE...p',
    '112133333211 | ....ELEEE...',
    '111111111111 | ............',
    '111111111111 | ............',
    '111111111111 | .p........p.',
    '111111111111 | ....PPPP....',
    '111111111111 | ...pPPPPp...',
], dungeon=True, note="Boss: the old king's throne and sarcophagus crown a stepped barrow (5); his guard holds the ring below it (3). Standing stones ring the chamber.")

M('dgm_bonehall_pit_4', 'The throne of ribs', 'ash', [
    '44444455444444 | ...n..jx..n...',
    '44444455444444 | .x....x.......',
    '44444444444444 | ....EE.LEE..x.',
    '44444444444444 | .....EE.E.....',
    '44434212223444 | .f..........f.',
    '22222000022222 | ..............',
    '22222000002222 | x.............',
    '22220000002222 | ......x.......',
    '22222000002222 | .............x',
    '22222000022222 | ..............',
    '22222221222222 | ..............',
    '22222222222222 | ..............',
    '22222222222222 | ..x..PPPP..x..',
    '22222222222222 | .....PPPP.....',
], dungeon=True, note='Boss: the throne of ribs on its bone mound (5) heads the upper stand (4); the fighting pit (0) below has a gate at each end.')

M('dgm_bubbling_vats_undercellar_4', 'The master batch', 'ash', [
    '444444444444 | ..f.uuu.f...',
    '444444444444 | ...EELEE....',
    '444444444444 | .E...u..E.E.',
    '040000004003 | ...yy.y...y.',
    '040000004002 | ..y..y......',
    '040000004001 | .....yy.....',
    '040000004000 | ..y.......y.',
    '030000004000 | ....y..y....',
    '020000004000 | ..........y.',
    '010000003000 | ....y.......',
    '000000002000 | ...PPPP.....',
    '000000001000 | ...PPPP...y.',
], dungeon=True, note='Boss: the master vat on its gantry (4). Two one-file catwalks run out over the sludge floor and end in ladders; a stair of crates climbs the east wall.')

M('dgm_fading_wards_vault_4', 'The first ward', 'obsidian', [
    '11111111111111 | ..............',
    '1#1111111111#1 | .#..........#.',
    '11#11111111#11 | ..#........#..',
    '11113333311111 | k.............',
    '11113333331111 | ....oEEEEo...k',
    '11233333331211 | .....EELE.....',
    '11133333333111 | ......a.......',
    '11133333333111 | ...o......o...',
    '11113333333111 | ..............',
    '11#13333331111 | ..#.o....o....',
    '1111132233111# | .............#',
    '1#1111111111#1 | .#..........#.',
    '#1111111111111 | #....PPPP.k...',
    '11111111111111 | ...k.PPPP.....',
], dungeon=True, note='Boss: the first ward is a round dais (3) of failing ward-stones about a cracked seal; voids split the vault floor where the seal has given way.')

M('dgm_voldun_undercity_3', 'The tithe door', 'stone', [
    '000000000000 | hhhhhhhhhhhh',
    '444444444444 | .f..ELaE..f.',
    '444444444444 | ...EEEEE....',
    '222233332222 | c.c......c.c',
    '222222222222 | ..c.......c.',
    '222211112222 | c.c......c.c',
    '010000000010 | ............',
    '000000000000 | ..p.c..c.p..',
    '000000000000 | ............',
    '000000000000 | ..c.p..p.c..',
    '000000000000 | ....PPPP....',
    '000000000000 | ....PPPP....',
], dungeon=True, note='Boss: the tithe door is a wall across the head of the stair, the tithe altar before it on the landing (4). Library balconies (2) flank the stair.')

M('dgm_drowned_idol_depths_1', 'The offering pool', 'swamp', [
    '333333333333 | r..LEEE....r',
    '333333333333 | ...EEEE..a..',
    '222222222222 | .r........r.',
    '221111111122 | ...ww..ww...',
    '220000000022 | ..wwww.www..',
    '220000000022 | ..ww..wwww..',
    '220000000022 | ..www.w.ww..',
    '221000000122 | ...www..ww..',
    '111111111111 | .r.......r..',
    '111111111111 | ...r........',
    '111111111111 | ...PPPP.....',
    '111111111111 | r..PPPP...r.',
], dungeon=True, note='Offering ledges step down into a drowned pool (0) with an offering stone at the head; the pool is crossed on submerged stones, or skirted on the raised banks (2).')

M('dgm_drowned_idol_depths_2', 'The silt stair', 'swamp', [
    '666666666666 | ....PPPP....',
    '666666666666 | r...PPPP...r',
    '444444444454 | .w..ww.....r',
    '444444444444 | ..w....ww...',
    '444444444444 | r....w....w.',
    '232222222222 | ..r..w...w..',
    '222222222222 | .....ww.....',
    '222222222222 | w.ww.....r..',
    '000000000010 | ..ww..w.....',
    '000000000000 | w...LEEE..ww',
    '000000000000 | ww..EEEE...w',
    '000000000000 | www..ww.wwww',
], dungeon=True, note='A switchback down three drowned terraces (6, 4, 2) to the silted bottom (0): one stair per drop, east, west, east. The party starts at the top this time.')

M('dgm_thistledown_well_2', 'The flooded chamber', 'cave', [
    '#3333333333# | #.k......k.#',
    '#3333333333# | #..........#',
    '333000000222 | ...wwwwww...',
    '333000000222 | PP.wwwwww.EE',
    '333000000222 | PP.wwwwww.EE',
    '333210012222 | PP...ww...LE',
    '333000010222 | PP.ww...w.EE',
    '333000000222 | ...wwwwww...',
    '333000000222 | ...wwwwww...',
    '333210012222 | ............',
    '#3333333333# | #.....k....#',
    '##33333333## | ##........##',
], dungeon=True, note='A drowned cave: two ledges (3 and 2) face each other over deep water, joined by a line of stepping stones, a wet sill in the south and the long ledge round the top.')

M('dgm_silt_wharf_undercroft_2', 'The sunk cellar', 'ruins', [
    '000111333333 | ww..c...LEEE',
    '000111333333 | w.w.....EEEE',
    '000112333333 | ww.c..b....c',
    '000011133333 | w.ww.......c',
    '000011133333 | ww...c......',
    '000011123333 | www......c..',
    '000011133333 | ww.ww.......',
    '000001113333 | wc.w......c.',
    '111000111222 | ...ww.c.....',
    '111100011111 | ....w.......',
    '111110001111 | PPPP.w....c.',
    '111111001111 | PPPP..w.....',
], dungeon=True, note='A half-sunk warehouse: the west end is under water among floating crates, the east end a dry loading shelf (3) with two stairs up.')

M('dgm_oathstone_crypt_1', 'The unsworn hall', 'crypt', [
    '111111111111 | ....LEEE....',
    '111111111111 | ....EEEE....',
    '000000000000 | ............',
    '002100210000 | g..........g',
    '000000000210 | ....p.......',
    '000000000000 | ............',
    '000210021000 | ............',
    '000000000000 | .p........p.',
    '000000000210 | ............',
    '002100210000 | g...........',
    '000000000000 | ..PP.p..PP.g',
    '000000000000 | ..PP....PP..',
], dungeon=True, note="A hall of empty plinths (2) where the oath-breakers' statues stood; each plinth has one step up, so they make perches and cover through the whole hall.")

M('dgm_kings_barrow_depths_2', 'The hall of banners', 'crypt', [
    '000002200000 | .....LE.....',
    '#0000220000# | #g..nEE....#',
    '#0000220000# | #....EEn..g#',
    '000012200000 | .....EE.....',
    '000002200000 | .......n....',
    '#0000220000# | #...n.....g#',
    '#0000221000# | #g.........#',
    '000002200000 | ....n.......',
    '000002200000 | .......n....',
    '#0001220000# | #.........g#',
    '#0000220000# | #PP....nPP.#',
    '000002200000 | .PP.n...PP..',
], dungeon=True, note='A raised processional walk (2) runs the length of the hall between ranks of banners; the guard holds the walk, the party comes up the low side aisles past the tomb niches.')

M('dgm_sunken_cloister_crypt_1', 'The nave', 'crypt', [
    '#33333333### | #..LEEE..###',
    '#33333333### | #..EEEE.p###',
    '333333332### | .p.......###',
    '3333333321## | ...g...p..##',
    '33333332100# | .p.........#',
    '3333332100## | ......g...##',
    '333332110000 | .p..........',
    '#33332100000 | #.....g..x..',
    '##3321000000 | ##..........',
    '###210000000 | ###..g...x..',
    '####00000000 | ####PPPP....',
    '#####0000000 | #####PPPP...',
], dungeon=True, note='Half the nave floor (3) has fallen into the crypt below (0): the party climbs from the crypt up the rubble slope or the crypt stair at the west end.')

M('dgm_skull_quarry_pits_3', 'The deep seam', 'quarry', [
    '############## | ##############',
    '444444444444## | fLEE.EE.c...##',
    '444444444444## | EEEEc.......##',
    '######4###44## | ######.###..##',
    '######3###33## | ######.###..##',
    '######2###33## | ######.###..##',
    '##2222222222## | ##...c.....x##',
    '##2222222222## | ##.......c..##',
    '##22###2###### | ##..###.######',
    '##11###1###### | ##..###.######',
    '##11###1###### | ##..###.######',
    '##000000000000 | ##...c...PPPP.',
    '##000000000000 | ##....c..PPPPx',
    '############## | ##############',
], dungeon=True, note='A mine seam zigzags down through the rock in three runs (4, 2, 0) with ore carts left in it; two crawlways cut the corners for the bold.')

M('dgm_bonehall_pit_3', "The champions' row", 'ash', [
    '111100003333 | ....LEEE.f..',
    '111100003333 | .p..EEEE....',
    '111100003333 | ..p.......x.',
    '#11100001233 | #x..........',
    '111100003333 | .p.........f',
    '111100003333 | ..p...x.....',
    '#11100003333 | #x.......x..',
    '111100003333 | .p..........',
    '111100003333 | ..p.........',
    '#11100001233 | #..........f',
    '111100003333 | .x..PPPP....',
    '111100003333 | ....PPPP..x.',
], dungeon=True, note="A processional (0) between the champions' statue alcoves (1) on the west and a high viewing gallery (3) on the east, reached by two stairs.")

M('dgm_fading_wards_vault_3', 'The sealed stair', 'obsidian', [
    '555555555555 | o...PPPP...o',
    '555555555555 | ....PPPP....',
    '##55444455## | ##o......o##',
    '##54333345## | ##........##',
    '##43333334## | ##.o....o.##',
    '##32222223## | ##........##',
    '##21111112## | ##..o..o..##',
    '##21111112## | ##........##',
    '#1100000011# | #..........#',
    '100000000001 | ..EEELEEEE..',
    '000000000000 | .f........f.',
    '000000000000 | hhhhhhhhhhhh',
], dungeon=True, note='The party starts at the top this time: a broad stair falls between ward-stones to the sealed door (a wall across the foot), where the guardians wait.')

M('dgm_rat_run_warren_2', 'The sorting room', 'cave', [
    '000000022222 | ..c....LEEE.',
    '000000022222 | .c.....EEEE.',
    '000000122222 | ....c.......',
    '000000022222 | .c.......c..',
    '000000000000 | ............',
    '000000000000 | .ccc.cc.ccc.',
    '000000000000 | ............',
    '000000000000 | c....c......',
    '000000000000 | cc.ccc.ccc..',
    '000000000000 | ............',
    '000000000000 | PPPP.....c..',
    '000000000000 | PPPP...c....',
], dungeon=True, note="Nearly flat: aisles of stacked crates, and the smugglers' loading platform (2) in the far corner with one step up.")

M('dgm_voldun_undercity_1', 'The book stair', 'stone', [
    'XXXXXXXXXXXX | f..PPPP.....',
    'XXXXXXXXXXXX | ...PPPP....f',
    'XXXXXXXXXXXX | ............',
    '0000000000JJ | hhhhhhhhhh..',
    '5F6G7H8I9999 | ......c.....',
    '5F6G7H8I9999 | ..c.........',
    '5F6G7H8I9999 | ............',
    'EE########## | ..##########',
    '4D3C2BA00000 | ............',
    '4D3C2BA00000 | .........c..',
    '4D3C2BA00000 | ....c..LEEE.',
    '4D3C2BA00000 | .......EEEE.',
], dungeon=True, tall=True, note='A switchback stair down from the reading floor (10), behind a wall of towering bookshelves (12) with a gap at the east end: west down the first flight (9 to 5), round the end of a light-well, and back east down the second (4 to 0) to the stacks at the bottom. Both flights are long slopes; climbers can cut over the shelves.')

M('dgm_rat_run_warren_1', 'Tunnel mouth', 'cave', [
    '#2222222222# | #f.EELEEE.f#',
    '#2222222222# | #...E..E...#',
    '#2222222222# | #.....c....#',
    '#2222##2222# | #....##....#',
    '#111####111# | #...####...#',
    '111111111111 | .c..........',
    '###11111#### | ###.....####',
    '###00000#### | ###.....####',
    '###00000#### | ###....r####',
    '###00000#### | ###r....####',
    '###00000#### | ###.PPPP####',
    '###00000#### | ###rPPPP####',
], dungeon=True, note='A reed-hidden tunnel mouth opens on a cross gallery; two narrow runs climb from it to the guard chamber (2) at the back.')

M('dgm_old_toll_cellars_1', 'The stair', 'ruins', [
    '555555555555 | .f..PPPP....',
    '555555555555 | ....PPPP..f.',
    '####5555#### | ####....####',
    '######55#### | ######..####',
    '######554### | ######...###',
    '#####5544### | #####pp..###',
    '###005533### | ###..pp..###',
    '###01123#### | ###.....####',
    '####1122#### | ####....####',
    '#00000###### | #.....######',
    '000000000000 | ....LEEE..c.',
    '000000000000 | .c..EEEE....',
], dungeon=True, note='A spiral stair winds round a stone newel from the toll-house floor (5) to the cellar (0); the party starts at the top. Where the turn of the stair passes over itself the drop is sheer.')

M('dgm_old_toll_cellars_2', 'The tally room', 'ruins', [
    '222111111111 | .f..LEEE..f.',
    '222111111111 | ....EEEE....',
    '222111111111 | ..c.........',
    '221111111111 | ...cccc.ccc.',
    '221111111111 | ............',
    '221111111111 | ...ccc.cccc.',
    '211111110001 | ...........c',
    '211111110001 | .c.........c',
    '111111112111 | ...cccc.....',
    '111111111111 | ............',
    '111111111111 | ...PPPP.....',
    '111111111111 | c..PPPP...c.',
], dungeon=True, note="Long tally tables fill the room; a clerks' gallery (2) runs down the west wall, and a trapdoor stair drops into the strongroom pit (0) in the east.")

M('dgm_thistledown_well_1', 'Down the shaft', 'cave', [
    '666666666666 | f...PPPP....',
    '666666666666 | ....PPPP....',
    '###666666### | ###......###',
    '##55###66### | ##..###..###',
    '##44####66## | ##..####..##',
    '#33#####33## | #..#####..##',
    '##33####33## | ##..####..##',
    '##22###33### | ##..###..###',
    '###111222### | ###......###',
    '###00011#### | ###.....####',
    '000000000000 | ....LEEE....',
    '000000000000 | ....EEEE...f',
], dungeon=True, note='A great shaft drops through the middle of the floor. The party starts at the top (6): the west ledge steps steadily down, the east ledge drops sheer halfway, so only climbers can take it all the way down.')

M('dgm_frozen_falls_cave_1', 'The ice shelf', 'snow', [
    '333333333333 | i..LEEE...i.',
    '333333333333 | ...EEEE.....',
    '33#33333##33 | .i#.....##.i',
    '33##3333#333 | ..##....#...',
    '333333333321 | .........i..',
    '100000000000 | ............',
    '000000000000 | ..w.....w...',
    '000000000000 | .....ww.....',
    '001000000100 | .i.....w....',
    '111000000111 | ............',
    '111111111111 | ...PPPP.....',
    '111111111111 | i..PPPP...i.',
], dungeon=True, note='An ice shelf (3) split by crevasses overhangs a frozen lake (0) with a few holes in the ice; only its two ends come down to the lake.')

M('dgm_frozen_falls_cave_2', 'The blue gallery', 'snow', [
    '############## | ##############',
    '33111111111111 | PP............',
    '33111111111111 | PP.i.i.i.i....',
    '33111111111111 | PP..i.i.i.i...',
    '33111111111111 | PP............',
    '22000000000011 | ....w...w..w..',
    '11000000000022 | .....w...w..LE',
    '11111111111122 | ............EE',
    '11111111111122 | ...i.i.i.i..EE',
    '11111111111122 | ....i.i.i.i.EE',
    '11111111111122 | ..............',
    '############## | ##############',
], dungeon=True, note='A long ice gallery between rows of icicle pillars, with a frozen stream (0) down the middle; a high ice step (3) at the west end, a lower one (2) at the east, where the sides start.')

M('dgm_sunken_cloister_crypt_2', "The cantor's gallery", 'crypt', [
    '33333333333333 | .....PPPP.....',
    '33333333333333 | .....PPPP.....',
    '33333333333333 | ....p....p....',
    '33333333333333 | .p..........p.',
    '33333333333333 | ..............',
    '33333000033333 | ..............',
    '33333000003333 | ..............',
    '33330000003333 | p....gLEEg...p',
    '33210000000123 | .......f......',
    '33330000003333 | .....EEEEE....',
    '22232000002322 | ......g.g.....',
    '22232000023222 | ..............',
    '22223222223222 | ..............',
    '22223333332222 | ..............',
], dungeon=True, note="A horseshoe gallery (3) rings the sunken choir (0) where the cantor's dead sing round a brazier; two stairs lead down into it, and the party starts on the gallery.")

M('dgm_silt_wharf_undercroft_1', 'The loading dock', 'ruins', [
    '22222222222222 | .....LEEE.....',
    '22222222222222 | ...c.EEEE.c...',
    '22222222222222 | ..............',
    '02222000022222 | h....wwww..c..',
    '02222000022222 | hcc..wwww...c.',
    '22222000022220 | .....wwww....h',
    '22222111122220 | ......c......h',
    '11111000011111 | .....wwww.....',
    '11111000011111 | .....wwww...c.',
    '11111000011111 | ..c..wwww..c..',
    '11111000011111 | .....wwww.....',
    '11111111111111 | ..............',
    '11111111111111 | .....PPPP.....',
    '11111111111111 | .....PPPP.....',
], dungeon=True, note='A barge slip cuts the dock in two, crossed only by a moored barge (1); raised loading platforms (2) with crate stacks stand on both sides of it.')

M('dgm_applecourt_cellars_1', 'The orchard cellar', 'ruins', [
    '222222222222 | ..c.LEEE.c..',
    '222222222222 | .c..EEEE..c.',
    '222111111222 | ....u.......',
    '221111111122 | .c.c.c..c.c.',
    '111111111111 | ............',
    '111000000111 | .c.c...c.c..',
    '110000000011 | ............',
    '110000000011 | ..c..c..c...',
    '111000000111 | ............',
    '111111111111 | .c.c...c.c..',
    '111111111111 | ...PPPP.....',
    '111111111111 | c..PPPP...c.',
], dungeon=True, note='A cellar of apple barrels stepping down to a sunken root store (0); the cider press stands on the upper floor (2) at the back.')

M('dgm_applecourt_cellars_2', 'The wine vault', 'ruins', [
    '111111111111 | LEEEEEEE....',
    '111111111111 | .ccc.ccc....',
    '111111111111 | ..........c.',
    '111111111111 | .c.ccccc..c.',
    '111100001111 | ..........c.',
    '111000001111 | ..........c.',
    '111000001111 | ............',
    '111000011111 | ............',
    '111111111222 | .ccccc.c....',
    '111111111222 | .........PP.',
    '111111111222 | .cc.cccc.PPP',
    '111111111222 | .........PPP',
], dungeon=True, note='Long barrel racks make aisles with one gap each; a sunken tasting floor (0) lies in the middle and a raised cask stage (2) in the corner where the party comes in.')

M('dgm_skull_quarry_pits_1', 'The bone terraces', 'quarry', [
    '666666666666 | ....LEEE....',
    '666666666666 | ....EEEE....',
    '444544445454 | .......x....',
    '445444454444 | ...x........',
    '454444544445 | ......x.....',
    '332223222232 | ............',
    '222232222322 | ..x.....x...',
    '222322223222 | ............',
    '001000010100 | ............',
    '010000100001 | ....x.......',
    '000000000000 | ..PPPP....x.',
    '000000000000 | ..PPPP......',
], dungeon=True, note='Quarry terraces (0, 2, 4, 6) littered with bones; each sheer face has one or two cut steps, and loose blocks make knee-high rises on every terrace.')

M('dgm_skull_quarry_pits_2', 'The ossuary', 'quarry', [
    '00000000000000 | .....LEEE.....',
    '00000000000000 | .....EEEE.....',
    '00000000000000 | ....x.........',
    '00000000000000 | ...x.xxxxx....',
    '00000000000000 | ...x.x....x...',
    '00000011100000 | ..........x...',
    '00000013310000 | ...........x..',
    '00000133310000 | ...x...a...x..',
    '00000013310000 | ..x.x.........',
    '00000012100000 | ..x.x.........',
    '00000000000000 | ...x.x....x...',
    '00000000000000 | ...x.xxxxx.x..',
    '00000000000000 | .....PPPP.....',
    '00000000000000 | .....PPPP.....',
], dungeon=True, note='Two rings of stacked bones round a bone altar on a raised rotunda (3); each ring has a few gaps, never lined up.')

M('dgm_oathstone_crypt_2', 'The chisel chamber', 'crypt', [
    '111111111111 | .f..LEEE..f.',
    '111111111111 | ....EEEE....',
    '133311113331 | .b.....b....',
    '133211112331 | ............',
    '111111111111 | ............',
    '110000000011 | ..b....b....',
    '110000000011 | ............',
    '111111111111 | ............',
    '133311113331 | ..b......b..',
    '123311113321 | ............',
    '111111111111 | ...PPPP.....',
    '111111111111 | b..PPPP...b.',
], dungeon=True, note="Masons' benches (3), each with one step up, and a sunken sawing floor (0) between them; half-cut blocks of stone lie everywhere.")

M('dgm_oathstone_crypt_3', 'The names', 'crypt', [
    '222222222222 | .g..LEEE..g.',
    '222222222222 | ....EEEE....',
    '222222222222 | g.........g.',
    '222222222222 | .g..g.g..g..',
    '000002000200 | hhhhh.hhh.hh',
    '111111111111 | ............',
    '111111111111 | .g..g..g..g.',
    '111111111111 | ............',
    '001000001000 | hh.hhhhh.hhh',
    '000000000000 | ............',
    '000000000000 | ..PPPP......',
    '000000000000 | g.PPPP....g.',
], dungeon=True, note='Two long walls carved with names cross the crypt, each with gaps at different places; the floor steps up (0, 1, 2) behind each wall, and climbers can walk the wall tops.')

M('dgm_kings_barrow_depths_1', 'The sealed door', 'crypt', [
    '#2222222222# | #.p.LEEE.p.#',
    '#2222222222# | #...EEEE...#',
    '#2222222222# | #.g......g.#',
    '#0000010000# | #hhhhh.hhhh#',
    '##11111111## | ##........##',
    '###111111### | ###.p..p.###',
    '###111111### | ###......###',
    '####1111#### | ####....####',
    '####0000#### | ####....####',
    '###000000### | ###.g..g.###',
    '##00000000## | ##..PPPP..##',
    '##00000000## | ##..PPPP..##',
], dungeon=True, note='A narrowing passage climbs to the sealed door of the barrow: a wall across the forecourt with one breach where the seal was broken. Climbers can go over the wall.')

M('dgm_kings_barrow_depths_3', 'The long gallery', 'crypt', [
    '############## | ##############',
    '#0##1##1##0##0 | #.##g##g##g##.',
    '00001111110000 | ..............',
    '00001111110000 | .....f.....p..',
    '00001111110000 | PPp.........LE',
    '00001111110000 | PP..........EE',
    '00112222221100 | ...g..g..g....',
    '00112222221100 | ....g..g..g...',
    '00001111110000 | PP..........EE',
    '00001111110000 | PP.........pEE',
    '00001111110000 | ..p.....f.....',
    '00001111110000 | ..............',
    '#0##1##1##0##0 | #.##g##g##g##.',
    '############## | ##############',
], dungeon=True, note='A long burial gallery with niches in both walls and a raised line of sarcophagi (2) down the middle; the middle of the floor is a step higher than the ends, where the sides start.')

M('dgm_bubbling_vats_undercellar_1', 'The tanks', 'ash', [
    '000000000000 | ....yLEEE...',
    '000000000000 | .....EEEE.y.',
    '002200220000 | ............',
    '022202222200 | ..u...u.....',
    '002200222220 | .........u..',
    '001000002200 | y...........',
    '022221222220 | ............',
    '002200220000 | ...........y',
    '002220222000 | ...u...u....',
    '002200220000 | ............',
    '000000000100 | .....y......',
    '000000000000 | ..PPPPPPPP..',
], dungeon=True, note='Five vats on raised tank-ring walkways (2) and a gantry across the middle; you climb onto each from the sludge floor (0) at one step.')

M('dgm_bubbling_vats_undercellar_2', 'The cold store', 'ash', [
    '222222222222 | ..i.LEEE.i..',
    '222222222222 | ....EEEE....',
    '222111111222 | .cc.......cc',
    '221111111122 | ..c.cc.cc.c.',
    '111110011111 | ............',
    '111100001111 | .c.c....c.c.',
    '111100001111 | .c.c.ii.c.c.',
    '111110011111 | ............',
    '221111111122 | ..c.cc.cc.c.',
    '222111111222 | .cc.......cc',
    '222222222222 | ....PPPP....',
    '222222222222 | ..i.PPPP.i..',
], dungeon=True, note='Racks of crates in narrow aisles round a sunken cold pit (0) holding the ice blocks; the store steps down from both ends.')

M('dgm_bubbling_vats_undercellar_3', 'The sump', 'ash', [
    '111111111111 | LEEE........',
    '111111111111 | EEE.........',
    '111100200111 | E...yy.yy...',
    '111220200111 | .....y.yy...',
    '111020200011 | ...y.y.yyy..',
    '110000200011 | ..yyyy.yyy..',
    '112222222221 | ............',
    '110000200011 | ..yyyy.yyy..',
    '111000200011 | ...yyy.yyy.P',
    '111000200111 | ...yyy.yy.PP',
    '111100200111 | ....yy.yy.PP',
    '111111111111 | .........PPP',
], dungeon=True, note='A round sump of sludge fills the middle of the floor; only the pipes (2) cross it, meeting in the middle. The sides start in opposite corners.')

M('dgm_bonehall_pit_1', "The challengers' gate", 'ash', [
    '111111111111 | .n..LEEE..n.',
    '111111111111 | ....EEEE....',
    '111111111111 | ..x......x..',
    '123311113321 | .........f..',
    '123411114321 | .f..........',
    '100000000001 | .hhh.hh.hhh.',
    '000000000000 | ............',
    '000000000000 | ..x.....x...',
    '000000000000 | ............',
    '000000000000 | .x........x.',
    '000000000000 | ...PPPP.....',
    '000000000000 | x..PPPP...x.',
], dungeon=True, note="The challengers' gate: a wall across the hall with a gateway and a postern, two gate towers (4) behind it reached from inside. The challengers wait in the yard beyond.")

M('dgm_bonehall_pit_2', 'The blood sand', 'ash', [
    '22222222222222 | .........LEEEE',
    '22200010002222 | ...hhh.hhhEEE.',
    '22200000000222 | ...h......h...',
    '22000000000222 | ..h.......h...',
    '22000000000022 | ..h.x....x.h..',
    '20000000000022 | .h.........h..',
    '21000000000002 | ......p.....h.',
    '20000000000012 | .h.....p......',
    '22000000000002 | ..h.........h.',
    '22000000000022 | ..h.x....x.h..',
    '22200000000022 | ...h.......h..',
    '22200000000222 | ...h......h...',
    '22220001000222 | PPP.hhh.hhh...',
    '22222222222222 | PPPPP.........',
], dungeon=True, note='A round sand pit (0) inside a low arena wall with four gates; the stands (2) run round outside it. Two champion pillars stand in the sand.')

M('dgm_fading_wards_vault_1', 'The dark pillars', 'obsidian', [
    '000000000000 | k...LEEE...k',
    '000000000000 | ....EEEE....',
    '00a11a00a11a | ............',
    'a11a00a11a00 | .......o....',
    '1a00a11a00a1 | ............',
    '00a11a00a11a | .........o..',
    'a11a00a11a00 | ............',
    '1a00a11a00a1 | ...........o',
    '00a11a00a11a | ............',
    'a11a00a11a00 | .o..........',
    '000000000000 | ....PPPP....',
    '000000000000 | k...PPPP...k',
], dungeon=True, note='Many small levels: diagonal ribs of floor (½ and 1) run across the hall like ripples, every step a free half step, with dark ward-pillars standing on some of the crests.')

M('dgm_fading_wards_vault_2', 'The silent ring', 'obsidian', [
    '000000000000 | k..........k',
    '000000000000 | ............',
    '000011111000 | ............',
    '000133331000 | ....LEEE....',
    '000133333100 | ....oEEoE...',
    '00133##32100 | ...E.##....k',
    '00123##33100 | k....##.....',
    '001333331000 | ....o..o....',
    '000133331000 | ............',
    '000111110000 | ............',
    '000000000000 | ....PPPP....',
    '000000000000 | k...PPPP...k',
], dungeon=True, note='A raised ring (3) round a sealed hole in the floor, with ward-stones at its four corners; it is climbed only at its east and west stairs, and its guardians hold it.')

M('dgm_voldun_undercity_2', 'The reading-room of the dead', 'stone', [
    '000000000000 | hhhhhhhhhhhh',
    '333333333333 | ..f.LEEE.f..',
    '333333333333 | ....EEEE....',
    '302111111203 | .h........h.',
    '301111111103 | .h.c.c.c.ch.',
    '301111111103 | .h........h.',
    '301111111103 | .h.c.c.c.ch.',
    '301111111103 | .h........h.',
    '302111111203 | .h.c.c.c.ch.',
    '111111111111 | ............',
    '111111111111 | ...PPPP.....',
    '111111111111 | ...PPPP.....',
], dungeon=True, note="A reading room of long tables (1) under two mezzanine galleries (3) walled with shelves; the galleries are reached by a stair at each end of the room's upper floor.")

# ---- High-level dungeons, phase 1 (design/high_level_dungeons.md): the Carrow Dig and the Muster Below ----
M('dgm_carrow_dig_1', 'The cellar cut', 'ruins', [
    '333333333333 | c...PPPP...f',
    '333333333333 | ....PPPP...c',
    '3CC333333322 | ............',
    '0BB000000011 | ....cc......',
    '0AA000000000 | .........b..',
    '000000000000 | ...c....c...',
    '000011110000 | f....bb....c',
    '000011110000 | ............',
    '000000000000 | ..c.....c...',
    '00000##00000 | .....##.....',
    '000000000000 | ....LEEE....',
    '000000000000 | c...EEEE..f.',
], dungeon=True, note="The tower's cellar (3) with its floor dug away: the party stands on what is left of it. A spoil ramp leads down in the west, dug steps in the east, and the middle is a sheer drop into the cut (0).")

M('dgm_carrow_dig_2', 'The spoil heap', 'cave', [
    '000000000000 | ....LEEE...c',
    '000000000000 | c...EEEE....',
    '00AAAA000000 | .........c..',
    '0AABBB000000 | ..........c.',
    '0ABCC3000000 | .......b....',
    'ABC333300000 | ...........f',
    'ABC333300000 | .........b..',
    '0ABCC3000000 | ........c...',
    '0AABBB000000 | ..........c.',
    '00AAAA000000 | c...........',
    '000000000000 | ....PPPP...c',
    '000000000000 | .c..PPPP....',
], dungeon=True, note='A great heap of dug earth (3): an easy slope from the west, a sheer face on the east, where the diggers keep their crates. Whoever holds the top looks down on both ways round.')

M('dgm_carrow_dig_3', 'The coin room', 'ruins', [
    '#1111111111# | #c..LEEE..c#',
    '111111111111 | .c..EEEE..c.',
    '1b11111111b1 | ............',
    '11AA0000AA11 | c..........c',
    '1b1000000111 | ............',
    '11100aa00111 | c...c...c..c',
    '1110aaaa0111 | ............',
    '11100aa001b1 | c..c...c...c',
    '111000000111 | ............',
    '11AA0000AA11 | c..........c',
    '111111111111 | ....PPPP..c.',
    '#1111111111# | #...PPPP..c#',
], dungeon=True, note='A vault with coffers stacked along every wall. The middle of the floor is sunk (0) under a drift of loose coin (½), with a slope down at each corner. Some of the coffers are not coffers.')

M('dgm_carrow_dig_4', "The Paymaster's door", 'ruins', [
    '00000022000000 | hhhhhh..hhhhhh',
    '#222222222222# | #n..a.LE..a.n#',
    '#222222222222# | #....EEEE....#',
    '#221122221122# | #.....EE.....#',
    '11110BBB011111 | c............c',
    '1111AAAA011111 | ..............',
    '11100000001111 | ......cc......',
    '11100000001111 | .c..........c.',
    '11110000011111 | ..............',
    '11111111111111 | ..p........p..',
    '#111111111111# | #....PPPP....#',
    '#111111111111# | #c...PPPP...c#',
], dungeon=True, note='Boss: the strongroom door stands open in the far wall, and the Paymaster stands in it. The landing (2) is climbed by the middle slope or by a ledge step at either side; the counting floor before it is sunk (0).')

M('dgm_muster_below_1', 'The picket', 'crypt', [
    '000000000000 | n...LEEE...n',
    '000000000000 | ....EEEE....',
    '000000000000 | ..g......g..',
    '000000000000 | hhhh..hhhh..',
    '001111111100 | .......g....',
    '001111111100 | ...g........',
    '000AAAAAA000 | ............',
    '000000000000 | ..hhhh..hhhh',
    '000000000000 | f...........',
    '000000000000 | ....g....g..',
    '000000000000 | ....PPPP....',
    '000000000000 | n...PPPP...n',
], dungeon=True, note='Two lines of field wall with offset gaps, and a low bank (1) between them that the pickets hold. Going through a gap means turning a flank to the next line.')

M('dgm_muster_below_2', 'The long trench', 'crypt', [
    '22222222222222 | ...LEEE.....n.',
    '22222222222222 | ...EEEE....g..',
    '22222222222222 | .g......g.....',
    '22B00000000B22 | .......b......',
    '22A00000000A22 | ....x.........',
    '222222220022## | ............##',
    '##222222002222 | ##......x.....',
    '22B00000000B22 | ..............',
    '22A00000000A22 | .....x...b....',
    '22222222222222 | .g.......g....',
    '22222222222222 | .......PPPP...',
    '22222222222222 | .n.....PPPP...',
], dungeon=True, note='Two trenches (0) joined by a cut run across the field (2). The ground between them is a firing step. Each trench is crossed at its ends, by the slopes, or over the middle by those who can jump.')

M('dgm_muster_below_3', 'The field chapel', 'crypt', [
    '#222222222222# | #n....a.....n#',
    '#222222222222# | #...LEEEE....#',
    '1B2222222222B1 | ....EEE.......',
    '1A1111BB1111A1 | ..............',
    '100000AA000001 | .p..........p.',
    '10000000000001 | ....g....g....',
    '10000000000001 | .p..........p.',
    '1000000##00001 | .......##.....',
    '1000000##00001 | .p.....##...p.',
    '10000000000001 | ....g....g....',
    '1A0000000000A1 | ..............',
    '11111111111111 | .....PPPP.....',
    '#111111111111# | #f...PPPP...f#',
], dungeon=True, note='A chapel dug for an army: a nave (0) with a fallen floor in the middle, pillared aisles (1) down both walls, and the altar step (2) at the far end, climbed in the middle or from either aisle.')

M('dgm_muster_below_4', "The Marshal's tent", 'crypt', [
    '11111111111111 | .e....n....e..',
    '11122222221111 | .....LEE......',
    '11122222222111 | ....eEEEe.....',
    '11122222221111 | ....nEEn......',
    '11111BBB111111 | .n..........n.',
    '00000AAA000000 | ..............',
    '00000000000000 | .e..........e.',
    '00000000000000 | ...g..g..g....',
    '00000000000000 | ..............',
    '00000000000000 | .e..g..g..g.e.',
    '00000000000000 | ..............',
    '00000000000000 | .....PPPP.....',
    '00000000000000 | n....PPPP....n',
], dungeon=True, note='Boss: the Marshal holds a command mound at the head of the camp, between his tents. The parade ground (0) below is marked out in graves, rank and file; the slope in the middle is the way he expects you.')

# ---- High-level dungeons, phase 2: the Lowest Gallery and the Rootdark ----
M('dgm_lowest_gallery_1', 'The dead lift', 'cave', [
    '444444444444 | f...PPPP...c',
    '444444444444 | ....PPPP....',
    '4DD4##444444 | ............',
    '3CC3###44333 | ............',
    '2BB2###33333 | ..........b.',
    '1AA1###32222 | ............',
    '0000###22222 | b...........',
    '0000###11111 | .......b....',
    '00000##11100 | ............',
    '000000000000 | ..c.......b.',
    '000000000000 | ....LEEE....',
    '000000000000 | c...EEEE...f',
], dungeon=True, note='The lift shaft is an open hole through the middle of the floor. A spoil ramp goes down in the west; in the east the old lift stages step down a level at a time beside the drop.')

M('dgm_lowest_gallery_2', 'The crystal cut', 'cave', [
    '333333333333 | k...LEEE...k',
    '333333333333 | ....EEEE....',
    '333333333CC3 | ..k.........',
    '311111111BB3 | ............',
    '311111111113 | ...k....k...',
    '1111####1111 | ............',
    '1111####1111 | ............',
    '311111111113 | ..k....k....',
    '3BB111111113 | ............',
    '3CC333333333 | .........k..',
    '333333333333 | ....PPPP....',
    '333333333333 | k...PPPP...k',
], dungeon=True, note='Two shelves (3) face each other across a worked-out seam (1), with a hole in its floor. Each shelf has one ramp, at opposite corners; everywhere else the way down is a fall.')

M('dgm_lowest_gallery_3', 'The chewed hall', 'cave', [
    '222222222222 | b...LEEE...b',
    '222222222222 | ....EEEE....',
    '2222222BB222 | ............',
    '1##112AA1122 | ............',
    '1##111111##1 | ....x.......',
    '111111111##1 | ............',
    '1111##111111 | ..b.......x.',
    '1111##111111 | ............',
    '1##1111##111 | ............',
    '1##1111##111 | ....b.......',
    '111111111111 | ....PPPP....',
    '111111111111 | b...PPPP...x',
], dungeon=True, note='Worm holes, two hexes across, bitten out of the floor of a miners hall. Every path runs between two of them, so a shove is worth more than a blow; the worms hold the raised end (2).')

M('dgm_lowest_gallery_4', 'The lowest gallery', 'cave', [
    '##3333333333## | ##b........b##',
    '#333333333333# | #...LEEE.....#',
    '33333333333333 | ....EEEE......',
    '33CC332233CC33 | ..............',
    '22BB221122BB22 | .x............',
    '11AA111111AA11 | ..............',
    '10000000000001 | .....x....b...',
    '10000###000001 | ..............',
    '10000###000001 | ..b...........',
    '11000000000011 | ..........x...',
    '11110000001111 | ..............',
    '#111111111111# | #....PPPP....#',
    '##1111111111## | ##f..PPPP..f##',
], dungeon=True, note='Boss: Grindmaw waits on the top terrace (3) of a pit it dug itself. Two slopes and a middle stair climb to it from the pit floor (0), past the hole it came up.')

M('dgm_rootdark_1', 'The leaf mouth', 'deepwood', [
    '000000000000 | M...LEEE...M',
    '000000000000 | ....EEEE....',
    '001100001100 | .........R..',
    '001100001100 | ..R.........',
    '000000000000 | ......r.....',
    '000111111000 | r.........d.',
    'AA01111110AA | ....R..R....',
    'BB11111111BB | ............',
    'CC22222222CC | .....d......',
    '333333333333 | d..........d',
    '333333333333 | ....PPPP....',
    '333333333333 | t...PPPP...t',
], dungeon=True, note='The way in under the Greatwood: a bank of leaf mould (3) falling to the first root hall (0). Slopes run down both sides, the middle goes down in steps, and great roots split the floor below into lanes.')

M('dgm_rootdark_2', 'The hanging garden', 'deepwood', [
    '111111111111 | M...LEEE...M',
    '111111111111 | ....EEEE....',
    '11#111111#11 | .....r......',
    '1##112211##1 | ............',
    '1##122221##1 | .....R......',
    '1##122221##1 | ............',
    '111112211111 | r.........r.',
    '11#111111#11 | ....M..M....',
    '1##11##11##1 | ............',
    '1##11##11##1 | ............',
    '111111111111 | ....PPPP....',
    '111111111111 | r...PPPP...r',
], dungeon=True, note='Woven roots hung over nothing. Three narrow ways lead up from the south, and all of them pass the knot of roots (2) in the middle, within reach of whatever is planted there.')

M('dgm_rootdark_3', 'The root hall', 'deepwood', [
    '00000000000000 | M....LEEE....M',
    '00000000000000 | .....EEEE.....',
    '000000AA000000 | ..............',
    'AB200ABBA002BA | ..............',
    '02220BCCB02220 | ...R......R...',
    '0022AB33BA2200 | ..............',
    '00000B33B00000 | r............r',
    '0022AB33BA2200 | ..............',
    '02220BCCB02220 | ...R......R...',
    'AB200ABBA002BA | ..............',
    '000000AA000000 | ..............',
    '00000000000000 | .....PPPP.....',
    '00000000000000 | M....PPPP....M',
], dungeon=True, note='A long back of root (3) lies down the middle of the hall, easy to climb from any side, with four sheer root ends (2) in the aisles. The high ground is in the open; the cover is below.')

M('dgm_rootdark_4', 'The heartroot', 'deepwood', [
    '#333333333333# | #R....RR....R#',
    '#333333333333# | #....LEEE....#',
    '33333333333333 | .....EEEE.....',
    '32233CCC332233 | M............M',
    '11122BBB221111 | ..............',
    '11111AAA111111 | ...R......R...',
    '00000000000000 | ..............',
    '000##000##0000 | ......r.......',
    '000##000##0000 | ..............',
    '00000000000000 | r............r',
    '00000000000000 | ....M....M....',
    '00000000000000 | .....PPPP.....',
    '#000000000000# | #r...PPPP...r#',
], dungeon=True, note='Boss: the Thorn Mother stands at the foot of the heartroot (3). One broad slope climbs to her, with root steps on both flanks; two sinkholes narrow the floor before it.')
