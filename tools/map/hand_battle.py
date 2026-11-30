"""Hand-drawn battle maps (story fights, zones, road pools). Format and checks: handlib.py; rules: design/battle_map_rules.md.
Rows are 'heights | marks'. Heights: 0-9, X (10, tall maps), A-J slopes (0.5-9.5), # void. Marks: . ground, P/E spawns, L enemy leader,
Z zone tile, prop letters (h = stone wall). Written out from the pass 2 sources on 2026-11-29 (map pass 3, phase 1); the formulas some
pass 2 maps were drawn with are kept in the Project copy of tools/map/ (pass 2) for reference."""
from handlib import M

M('tithe_raiders', 'The Tithe Barn', 'wheat', [
    '111111333311 | tLEEE.....c.',
    '111112333311 | .EEEE.......',
    '111111111111 | .c.......c..',
    '111111111111 | .....f......',
    '111000110010 | ...hhh..hh.h',
    'AAAAAAAAAAAA | ............',
    '000000000000 | ..t.c.....tt',
    '000000AA0000 | .t.......t.t',
    '00000A11A000 | ......b.....',
    '000000AA0000 | ..........t.',
    '000000000000 | PPPP........',
    '000000000000 | PPPP......d.',
], note='Raiders loot a walled tithe yard; the barn loft (3) overlooks the wall. Attackers come up the open west side or through the gate and postern.')

M('bandit_ford', 'Bandit Ford', 'plains', [
    '442222222211 | t...LEEE..tt',
    '553322222211 | ....EEEE.e.t',
    '55EDC2222111 | .f....ce..t.',
    '22BBBBBBBB1A | ..........r.',
    'BAAA1AAAAA0A | ....r.....r.',
    '000000000000 | www..wwwww.w',
    '000000000000 | ww..wwwwww.w',
    '000000000000 | ....r.......',
    'A1AAAAAAA1AA | .t.......b..',
    '111111111111 | ..c.........',
    '111111111111 | t...PPPP...t',
    '111111111111 | ....PPPP..tt',
], note='The bandits hold the north bank; a bluff (5) with a sheer face overlooks the ford, reached only by a ramp from the camp. Both banks slope down to the water; a one-tile stepping-stone crossing in the east flanks the camp.')

M('marches_defence', 'Raiders at the Marches', 'plains', [
    '000000000000 | ..t.LEEE..t.',
    '000000000000 | ....EEEE....',
    '00A1A0000000 | .b......c..t',
    '00A1A0000000 | c....d....t.',
    'AAAAAAAAAAAA | ............',
    '000001100011 | hhhhhZZhhh.b',
    '111111111111 | .....ZZ.....',
    '111441111111 | ............',
    '111231111111 | .........e..',
    '111111111111 | ..f.........',
    '111111111111 | ...PPPP.....',
    '111111111111 | ...PPPP.....',
], zone='centre', note='Hold the gate. The road slopes up to it; a watch tower (4) behind the wall, climbed by ledge steps, covers it; the raiders can flank through a breach in the east end.')

M('thornfield_camp', 'Thornfield Raider Camp', 'wheat', [
    '033333333011 | h.LEEE.e.ht.',
    '033333333011 | h.EEEE.ZZh..',
    '033333333011 | h.e..f.ZZh..',
    '033333333CB1 | h...........',
    '000330000011 | hhh..hhhhh..',
    'mmmmmmmmmmA0 | ...........t',
    'MMMMMMMMMM00 | ..........t.',
    'llllllllll00 | ..........t.',
    'bLbLLbLbLL00 | c.t..c.d....',
    'kkkkk1kkkk00 | .....c....t.',
    '000000000000 | PPPP........',
    '000000000000 | PPPP.....t..',
], zone='enemy_camp', note='Storm the palisaded camp on its rise (3): a front gate at the top of a long, gentle open slope, or the sunken east lane (its banks a short cliff, Jump 2 only) up a ramp to the back gate.')

M('mosswood_camp', 'Mosswood Camp', 'forest', [
    '33CBA00AA444 | tt....t..t.t',
    '3CBA0000A444 | ....r.et....',
    '3CA00000A444 | ...cLEEE.f..',
    '3CA00000A443 | ....EEEE....',
    '3CA00000ABC3 | ...t...e....',
    '3CBAAAAABBC3 | ............',
    '3CBBBBBBBBC3 | t...........',
    '222222222222 | .tttt..tt.t.',
    '222222222222 | t.....t.t..t',
    '222222222222 | ..t.t......t',
    '222222222222 | PPPP..t..t..',
    '222222222222 | PPPP...t....',
], note='The camp sits in a hollow with slopes down from the rim; a rock shelf (4) in the north-east overlooks it with a sheer face to the hollow. Attackers come through the trees on the rim.')

M('signal_tower', 'Signal Tower', 'stone', [
    '2222222222 | ..b.LEEE..',
    '2222222222 | ....EEEE.b',
    '2222XXXJ22 | ....f.....',
    '2222XXXI22 | ..........',
    '2222222H22 | ..........',
    '22CDEFG722 | .b........',
    '2222111111 | ..........',
    '0011100000 | ....b.....',
    '0000000110 | .b........',
    '0000000000 | ........b.',
    '0000000000 | ..PPPP....',
    '0000000000 | ..PPPP..b.',
], tall=True, note='One dominant high point: a sheer signal tower (10) with the beacon on top, reached by a single ramp that winds round its south and east faces from the yard (2).')

M('beacon_hill', 'Beacon Hill', 'highland', [
    '111111111111 | t..LEEE....t',
    '111111111111 | ...EEEE..b..',
    '112111111111 | .b........bt',
    '123444444DCB | ............',
    '123455665EDC | ......f.....',
    '123445555EDC | ........b...',
    '12234EEEEDCB | ..b.........',
    '1123DDDDDCBA | ............',
    '0112CCCCCBA0 | b...........',
    '001BBBBBBA00 | ..........b.',
    '000AAAAAA000 | ............',
    '000000000000 | ..PPPPPPPP..',
], note='A beacon on a hill: a broad slope up the south side to the summit (5) and the beacon (6), a sheer north face with two narrow goat tracks.')

M('giants_tooth', "Giant's Tooth", 'stone', [
    '11112222221111 | ..b.......b...',
    '11123666632211 | ..............',
    '11122666654311 | .b............',
    '11122666642111 | PP...........b',
    '11112333321111 | PP..........LE',
    '11000111100011 | PP..b....b..EE',
    '11000111100011 | PP..........EE',
    '11112333321111 | ............EE',
    '11234555522111 | b.............',
    '11122555521111 | ............b.',
    '11112555532111 | .b............',
    '11111222211111 | .........b....',
], note='Two crags split by a cleft road. The north crag (6) is climbed from the east, the south crag (5) from the west; the sides start at either end of the cleft.')

M('bone_bridge', 'Bone Bridge', 'fen', [
    '111111111111 | t..LEEE....d',
    '111111111111 | ...EEEE..x..',
    '111111122111 | .x.....x....',
    '111001001111 | d..hh.hh...x',
    '000002000000 | w.www.wwwwww',
    '000003000000 | w.www.wwwwww',
    '000003000000 | w.www.wwwwww',
    '000002000000 | w.www.wwwwww',
    '111111111222 | ..x.........',
    '111111111222 | .d.......x..',
    '111111111111 | ......PPPP..',
    '111111111111 | x.....PPPP.d',
], note='A humped bone bridge (3) over deep water between two walled bridge-heads; a one-file reed ford far to the west is the only other way over.')

M('road_highland_a', 'Mountain Pass', 'stone', [
    '55211111BC34 | ...LEEE.....',
    '5521111B1234 | ...EEEE.b...',
    '55322222B244 | ...b........',
    '553C333C2144 | ............',
    '554333332144 | .....b......',
    '555333332244 | ............',
    '5E533333C244 | ............',
    '4443CC322144 | ...b........',
    '3322C221B144 | ..........b.',
    '221222211111 | .......b....',
    '10000000AAAA | ............',
    'A00000000000 | ..PPPPPPPP..',
], pool='highland', note='A road up to a saddle. The east ledge (4) is reached only from the north end; the broad west shoulder (5) is a long scramble from the south.')

M('road_ruins_a', 'Fallen Cloister', 'ruins', [
    '2222223455 | LEEE......',
    '2222222355 | EEEE......',
    '2000222222 | .hhh...p..',
    '2210000022 | .........p',
    '2200000022 | ..........',
    '2200000022 | p....b..p.',
    '2200000122 | ..........',
    '2222222222 | p.p.p.p.p.',
    '1111111111 | PPPP...g..',
    '1111111111 | PPPP.g...g',
], pool='ruins', note='A cloister walk (2) round a sunken garth with two stairs down; a broken bell tower (5) stands in the north-east corner.')

M('muster_field', 'Muster Field', 'plains', [
    '111111111111 | .n...LEEE..t',
    '133321111111 | .....EEEE...',
    '133211111111 | ....n.....c.',
    '111111111111 | ....c.....c.',
    '000000000000 | .hhh..hhh..h',
    '000000000000 | ............',
    '000000000000 | .e..e..e....',
    '000000000000 | ............',
    '000000000000 | .e.PPPP.e..f',
    '000000000000 | ...PPPP..e..',
], note='A muster ground: flat, with a timber reviewing stand (3) by the banners and a half-built palisade across the middle.')

M('corner_ambush', 'Corner Ambush', 'forest', [
    '3333333C2222 | t.t.t.t.LEEE',
    '333333222222 | .t.tt.t.EEEE',
    '23333C212222 | t...t..t.b..',
    '12CCC1101222 | .t...t......',
    '1B1BBBAA1B22 | ..t.......t.',
    '11110AA11BB2 | t...d.......',
    'A11AAA11B1BB | .t.......t..',
    'AAAAA1B12C21 | ...........t',
    '000A11B2332B | ....t..t..t.',
    '000A11BC332B | ..........t.',
    '0000111BC21B | PPPP..t.....',
    '0000111BB111 | PPPP.t...t..',
], note='A road cut diagonally through the woods. The ambushers wait on the wooded ridge in the north-east; a knoll (3) in the south-east lets the travellers answer them.')

M('hollow_fields', 'The Hollow Fields', 'meadow', [
    'AA1222222222 | ....t...LEEE',
    '1A0122222222 | t...t...EEEE',
    '2B0A1222BB22 | ..r........t',
    'C2BA0121A0B2 | .t.......w..',
    'C3210A10AAB2 | ............',
    'D4321AA1BB22 | ...t........',
    'C322210A1222 | ....t.......',
    'C221B21A0122 | ......b.....',
    '2210A1210A12 | ..........t.',
    '221001221A01 | ...w........',
    '22222222210A | PPPP........',
    '22222222221A | PPPP......t.',
], note='Rolling fields cut by a sunken lane and dells; an oak mound (4) in the west is the one lookout.')

M('dewfall_glade', 'Dewfall Glade', 'meadow', [
    '000A1111A0 | t.t.LEEE.t',
    'A0111111A0 | .t.EEEE..t',
    '0111B221B0 | t......p.t',
    'A11BC332BA | .t...p.t..',
    '0111BC21B0 | t........t',
    'A100BBB110 | ..ww.....t',
    'A10011111A | .tww....t.',
    'AA11111100 | ..t....tt.',
    '0000A10AA0 | PPPP..t..t',
    '0000AA0000 | PPPP...t..',
], note='A ring of trees with three gaps round a spring and a fairy mound of standing stones (3).')

M('hungry_mile', 'The Hungry Mile', 'ash', [
    '1B22222B11 | d..LEEE..d',
    '1B22222B11 | ...EEEE...',
    '1AB222B011 | .......d..',
    '1AB2221ABB | d.........',
    '1A12221012 | ....c.....',
    '1001222123 | .d........',
    '###222##34 | ###...##p.',
    '###222##34 | ###.c.##..',
    'B1A1222B23 | .d........',
    '2101222B12 | ..........',
    '101222B01B | d......d..',
    '101222BA11 | ....c.....',
    '1122222B11 | ...PPPP..d',
    '1B22222B11 | d..PPPP...',
], note='A long raised road between ditches. Midway it crosses a dry gully on a causeway; the only other way over is the ruined waystation hill (4) to the east.')

M('road_forest_b', 'Woodland Clearing', 'forest', [
    '1111111111 | t.tt..LEEE',
    '1111111111 | .t.t..EEEE',
    '1111111111 | t......b.t',
    'AA11111111 | ......d..t',
    '0A11111BBB | t.....d...',
    '0A111B12CB | ..........',
    'AA1111233C | .....d....',
    '11111BC32B | ....d.....',
    '111111B211 | PPPP.....t',
    '1111111B11 | PPPP..t...',
], pool='forest', note='A clearing split by a fallen oak, broken in one place; its root plate and an old stump mound (3) give cover and height.')

M('road_snow_a', 'Snowfield', 'snow', [
    '111111111111 | i...LEEE..i.',
    '111111111222 | ....EEEE....',
    '111111112344 | .i..........',
    '##11###12344 | ##..###...i.',
    '1##11##12343 | .##..##.....',
    '11##11###232 | ..##..###.i.',
    '111111112221 | ..i.....i...',
    '111111111111 | .....i......',
    '111111111111 | ....PPPP..i.',
    '111111111111 | i...PPPP....',
], pool='snow', note='A snowfield cut by a crevasse. A narrow snow bridge crosses it in the middle; a serac ridge (4) in the east is the long way round.')

M('road_snow_b', 'Frozen Ford', 'snow', [
    '222222222222 | t..LEEE...tt',
    '222222222222 | ...EEEE..t..',
    '222222222222 | .t......t...',
    '112222221122 | ..........t.',
    '000000000000 | ....wwww.www',
    '000000000000 | .....www.www',
    '110011111111 | i...........',
    '111111111111 | ..t.....t...',
    '111111111111 | ....PPPP..t.',
    '111111111111 | t...PPPP....',
], pool='snow', note='A river under a high north bank: frozen and wide open in the west, a one-file stone ford in the east.')

M('road_volcanic_a', 'Ash Road', 'ash', [
    '44E555555E44 | .......v....',
    'DD444EEE443D | ..b.........',
    'CC3D344DD32C | .....b......',
    '22CC23DCCC22 | PP........LE',
    '222222222222 | PP...bbb..EE',
    '222222222222 | PP...bb...EE',
    '2222BBBB2222 | PP........EE',
    'BBBB1AABBBBB | ....v.......',
    '0000AA00000A | llll..lllll.',
    '000000000000 | llllllllllll',
], pool='volcanic', note='A road along a mountainside, blocked midway by a rockfall: over the rubble hump, along the upper ledge (5), or down past the lava.')

M('classic_ridge', 'Classic Ridge', 'plains', [
    '3321000000 | b...LEEE.b',
    '3332100000 | .....EEEE.',
    'm333210001 | ..b.....t.',
    'mm33321011 | ........b.',
    'MMm3332112 | ..........',
    'lMmmm33322 | .....b....',
    'L2MMMm3332 | .t........',
    'LlllMmm333 | ..........',
    'kLLLlM3333 | ......b...',
    'k1kLlMmm33 | .b........',
    '0000LlMMm3 | PPPP......',
    '0000LllM22 | PPPP....b.',
], note='A ridge runs corner to corner: a long gentle slope (half a level a tile) on the south-west approach, a stepped face down to the den in the low ground east of it; the crest is open to whoever climbs first.')

M('river_watch', 'River Watch Standoff', 'snow', [
    '111111111111 | tt..LEEE..t.',
    '111111111111 | ..b.......b.',
    '111111111111 | t.....d.....',
    '00A00B000000 | ww.ww.wwwwww',
    '000A22230000 | www.PPP.wwww',
    '000AB2540000 | www..P..wwww',
    '000022220000 | wwwwPPPPwwww',
    '000000B00000 | wwwwww.wwwww',
    '111111111111 | t..b......t.',
    '111111111111 | .......b....',
    '111111111111 | ....EEEE....',
    '111111111111 | t.t.......tt',
], note='Hold the watch islet. Bridges from both banks and a frozen shallow on the west slope up to it; its little tower (5), climbed by ledge steps, covers all three.')

M('iceflow_ambush', 'Iceflow Ambush', 'snow', [
    '44444444444444 | i....LEEE...i.',
    '44444444444444 | ..i..EEEE...i.',
    '4D4444DD4444D4 | ..........i...',
    'cC2##2CCc##2Cc | i..##....##...',
    '2B2##2BB2##2B2 | ..i##....##...',
    '1111##11##1111 | ....##..##....',
    '11111111111234 | .....PPPP.....',
    '11111111111235 | .....PPPP...i.',
    '11##11111##235 | ..##.....##...',
    '11##11111##123 | .i##.....##...',
    '11111111111112 | ......i.......',
    '11111111111111 | ..i.......i...',
], note='Caught on the glacier: the ambushers come down off the ice shelf (4) through slope chutes between crevasses and sheer ice faces, three of them broken by half-block ledges (2½) that agile units (Jump 2) can climb; a serac (5) in the south-east, climbed by icy steps, is the place to hold out.')

M('forge_trial', 'Forge Trial', 'volcanic', [
    '334444444433 | ..f.LEEE.f..',
    '344444444443 | ....EEEE....',
    '23DE57754432 | ....fZZ.f...',
    '22CFG7754322 | .....ZZ.....',
    '122B55543200 | ............',
    '011A33332100 | ............',
    '000000000000 | lll.lllll.ll',
    '000000000000 | lll.lllll.ll',
    '000000000000 | .v......b...',
    '000000000000 | ......v.....',
    '000000000000 | ....PPPP....',
    '000000000000 | ....PPPP....',
], zone='centre', note='Reach the anvil (7) atop the forge. Two causeways cross the lava: the west one meets a long winding slope, the east one a stair of ledges to a sheer face and the outer rim.')

M('ashen_obelisk', 'Ashen Obelisk', 'obsidian', [
    '111222222221 | k...........',
    '112c444444c1 | ....ELEEE...',
    '112c444444c1 | ....E.o..E..',
    '122c444444c1 | ......f.E...',
    '12224DD44421 | ............',
    '01122CC22210 | l..........l',
    '00111BB11100 | ll..k.....ll',
    '0000AAAA0000 | lll.......ll',
    '000000000000 | .ll...k.....',
    '000000000000 | ..ll.....k..',
    '000000000000 | ...PPPP.l...',
    '000000000000 | k..PPPP..ll.',
], note='The warlord waits by the black obelisk on its plinth (4): a processional ramp in the south, half-block terraces (2½) on both flanks that agile units (Jump 2) can climb from, a sheer back; lava fissures split the ash plain below it.')

M('road_marsh_a', 'Rotten Causeway', 'swamp', [
    '111111111111 | d..LEEE...r.',
    '111111111111 | ...EEEE..r..',
    '011000000110 | ...wwwwww...',
    '010000000100 | w.wwwwwww.ww',
    '011000000000 | w..wwwwwww.w',
    '010230000000 | w.w..ewww.ww',
    '011122000000 | w.....wwww.w',
    '010000000100 | w.wwwwwww.ww',
    '011000000110 | ...wwwwww...',
    '111111111111 | ..PPPPPPPP.d',
], pool='marsh', note='Two old causeways over deep water: the west one whole and raised, the east one rotten down to the mud; a stilt hut on a mound (3) between them, joined to the west by a plank walk.')

M('greycrown_peak', 'Greycrown Peak', 'stone', [
    '5577777778888X | .............n',
    '55577777778IJX | .b............',
    '5555777777788X | ......b.....f.',
    '55555777777788 | ..........b...',
    '35555577777778 | b..........p..',
    '33555556777777 | .........p....',
    '33345555777777 | ..............',
    '33335555577777 | ....b...b..b..',
    '12333555557777 | ..............',
    '11333355555777 | d.b....LEEE...',
    '11133335555577 | ........EEEE..',
    '11113333555556 | ...d.b........',
    '11111333345555 | PPPP..........',
    '11111123335555 | PPPP....d...b.',
], note='A mountainside in sheer steps from the south-west foot (1) to the high shelf (8), where a short slope climbs to the crown (10) and its banner. Each step has one or two stairs; the camp sits on the middle shelf (5).', tall=True)

M('king_spire', 'King of the Spire', 'highland', [
    '000000000000 | ....LEEE....',
    '000000000000 | ....EEEE....',
    '000000000000 | .b.......b..',
    '000022120000 | .........b..',
    '000025442000 | ............',
    '000346642000 | ...........b',
    '000246643000 | b...........',
    '000244520000 | ............',
    '000021220000 | ..b.........',
    '000000000000 | ..b.......b.',
    '000000000000 | ....PPPP....',
    '000000000000 | ....PPPP....',
], sym=True, note='Kept symmetric: a fair race up a three-tier spire (6). Each tier has its stairs a quarter-turn round from the last.')

M('ash_stair', 'The Ash Stair', 'ash', [
    '456455554545 | ....LEEE....',
    '546655554465 | ....EEEE...d',
    '434444545555 | ............',
    '534345343453 | .p..........',
    '324435532243 | ............',
    '242323333434 | ..........p.',
    '323423234232 | ..v...p.....',
    '232213323321 | .........d..',
    '323131111212 | ...p........',
    '231202312023 | ............',
    '121121102212 | ........p...',
    '111212010000 | d...........',
    '010000000101 | ....PPPP....',
    '100000000001 | ....PPPP....',
], note='Many small levels: a hillside of broken basalt columns climbing north, every column a step up or down from the next.')

M('brazier_peak', 'Brazier Peak', 'stone', [
    '############ | ############',
    '###55##56### | ###..##..###',
    '334555666533 | PP.f...f..LE',
    '334555666533 | PP........EE',
    '333444554333 | PP..b..b..EE',
    '333332222333 | PP........EE',
    '222221112222 | .....b......',
    '222111011122 | ..f..b...f..',
    '111110001111 | ............',
    '111000000011 | ..b......b..',
    '000000000000 | .....f......',
    '000000000000 | ............',
], note='A knife-edge summit ridge (6) above a cloud drop to the north. The sides start at either end of the ridge; the southern terraces below are the long way round.')

M('long_stair', 'The Long Stair', 'ruins', [
    '6666666666 | ..p.LEEE.p',
    '6666666666 | p...EEEE..',
    '6666666666 | ...f....f.',
    '4455555533 | .p......p.',
    '4445555433 | ..........',
    '4444444333 | p........p',
    '33#33##233 | ..#..##...',
    '3333##2222 | .p..##..p.',
    '3332222222 | ..........',
    '2222111222 | p........p',
    '2221111122 | ..........',
    '1111000111 | .p......p.',
    '0000000000 | ..PPPP....',
    '0000000000 | ..PPPP..g.',
], note='A temple stair: flights and landings up to the terrace (6). The middle flight has fallen in, so the climb goes by the west gallery (3-4) or the lower east one (2-3).')

M('warbanner_hill', 'Warbanner Hill', 'stone', [
    '00A111111A00 | ............',
    '0A1000001A00 | ...hhhhh....',
    '0AB0DDDD0100 | ...h....h.b.',
    'ABCD444D01A0 | ....LEE.h...',
    'A10D4444D01A | ..h.EEEE.h..',
    'A10D444D2BA0 | ..h.Enn.f...',
    '0AB2D44D0BA0 | ...c.ee.h...',
    '0AB0DDD01000 | ...h...h.b..',
    '00A10CC01A00 | ....h..h....',
    '00A1BBB1A000 | .b..........',
    '000AAA0A0000 | ......b.PPPP',
    '000000000000 | ..b.....PPPP',
], note='A war camp on a hilltop (4) inside a stone ring wall: a main gate to the south and a narrow sally gap to the west.')

M('twin_cliffs', 'Twin Clifftops', 'stone', [
    'XXXXXXXXXJ9I | ..LEEE..b...',
    'XXXXXXXXXXX8 | ..EEEE....b.',
    'XXXXXXXXXXXH | p.....p.....',
    'XXXXXJXXXX77 | .p..f.......',
    '#####I####G# | #####.####.#',
    '#####H####6# | #####.####.#',
    '#####G####6# | #####.####.#',
    '666666666666 | .....t...t..',
    '666666666666 | .t.......b..',
    '666666666666 | ...t........',
    '666666666666 | .b....PPPP.t',
    '666666666666 | t.....PPPP..',
], tall=True, note='Two clifftops over a bottomless ravine: a narrow slope bridge drops from the north cliff (10) to the south (6); in the east a path winds down the corner of the north cliff and over a rock arch, the long way round.')

M('last_cairn', 'Last Cairn', 'snow', [
    'BCD44442B1 | ...EbbE...',
    'BCD44442B1 | ...EbE....',
    'BCD44442B1 | ...LEEE...',
    'BCDD4432B1 | ..........',
    '11CCD32111 | .i......i.',
    'ABBCCCB11A | ..........',
    '001BBBBAAA | .ww.......',
    '0001111000 | www....i..',
    '000A11AA00 | .ww.......',
    '000AAA0000 | .........i',
    '0000000000 | ...PPPP...',
    '0000000000 | i..PPPP...',
], note='The cairn on its knoll (4): a sheer ice face on the east, a long slope on the west, a frozen tarn below.')

M('hollow_deep', 'Hollow Deep', 'cave', [
    '##5555###333 | ##..k.###...',
    '#55555#33333 | #.....#LEEE.',
    '#55554333333 | #....f.EEEE.',
    '#55ED333332# | #......b...#',
    '##3322222222 | ##..........',
    '#22211100022 | #...w...w...',
    '#BB100AAA112 | #...ww......',
    '#111A000A1B# | #....w...k.#',
    '##11AA0AA1## | ##........##',
    '11111A0112## | ....k...k.##',
    '1111111222## | PPPP......##',
    '1111###222## | PPPP###...##',
], note='A cave in shelves: the warden holds the middle shelf (3), a high shelf (5) behind it reached by a short slope, a pool-floored cavern below; the way in is a tunnel from the south-west.')

M('vane_smugglers', 'Port Vane Smugglers', 'salt', [
    '22222222222222 | c...PPPP...c..',
    '22222222222222 | ....PPPP..b...',
    '20000200022222 | .hhhh.hhh....c',
    '2022332220222B | .h.......h....',
    '20233322202BBB | .h..c....hc...',
    '20002000002B11 | .hhh.hhhhh....',
    'B111B111111111 | ..c.....LEEE.c',
    '11111111111111 | c.....c.EEEE..',
    '11111111111111 | ww.wwwwww.wwww',
    '2B1110000A1000 | ...wwwwww.wwww',
    '22100000000000 | c..wwwwwwwwwww',
    '21A00000000000 | ...wwwwwwwwwww',
], note='The smugglers work the quay; a walled warehouse with a loft (3) stands between them and the street, two piers run out into the harbour, and a beached hull lies in the west.')

M('felled_grove', 'Felled Grove', 'forest', [
    '3333333233 | tt.tt.t.tt',
    '3333333233 | .t.t.tt.t.',
    '3333333233 | t..t....t.',
    '2222222122 | LEEE..d...',
    '2222002022 | EEEE...d..',
    'BBBB00B0BB | ....c..d..',
    '1111111011 | .d...c..d.',
    '1111111011 | ..d.d.....',
    'AAAAAAA0AA | .......d..',
    '0000000000 | .d......c.',
    '0000000000 | ...PPPP...',
    '0000000000 | d..PPPP..d',
], note='A clear-cut hillside sloping down from standing forest: stumps and log stacks, a sawpit dug into the camp, and a log chute (0) cut straight down the hill.')

M('heartwood_poachers', 'Heartwood Poachers', 'deepwood', [
    '111111111111 | t.t..tt...t.',
    '111122221111 | ....tttt....',
    '111123321111 | t...ttt...t.',
    '111332233111 | .....t......',
    '112311113211 | ..t.e..e....',
    '113211112311 | ....LEEE....',
    '12C111111C21 | ...EEEE.f...',
    '1B1111111B21 | t.........t.',
    '111111111111 | ...t...t....',
    '111111111111 | t.....t...t.',
    '111111111111 | PPPP....t...',
    '111111111111 | PPPP..t....t',
], note="Poachers camp in the lap of a great heartwood, between two raised roots (3) that run down from the trunk; each root's tail slopes to the ground.")

M('gallows_hill', 'Gallows Hill', 'stone', [
    '224442222222 | ......g.LEEE',
    '246642222222 | .......gEEEE',
    '246664222222 | ...d..g..g.g',
    '2466F2BBBBBB | ..d.........',
    'B244E2AAAAAA | ............',
    'A222DCBA0000 | ............',
    '000000000000 | ......g..b..',
    '000000000000 | ..b.........',
    'AAAAAAAAAAAA | ............',
    '11111111B2B1 | .........b..',
    '111111111BB1 | ....PPPP....',
    '111111111111 | ....PPPP....',
], note='Gallows on a crag (6) in the west ringed by sheer terraces, climbed by one cut ramp up the south face; a walled-in graveyard on the high ground (2) in the north-east, a sunken road below both.')

M('golden_reach', 'The Golden Reach', 'wheat', [
    '111112222344 | .....LEEE...',
    '100012222344 | .hhh.EEEE...',
    '111111122334 | .......c..p.',
    '000011112233 | ...c........',
    '000001111222 | tt.ttt..t..t',
    '000000111122 | ............',
    '000000011111 | .c.....c....',
    '000000001111 | ..tt..tt.t..',
    '100000000011 | ............',
    '110000000001 | ....c....c..',
    '111100000000 | PPPP........',
    '111100000000 | PPPP......c.',
], note='Wheat terraces climbing to a mill knoll (4) in the north-east: a walled rick-yard by the mill, hedgerows with gaps lower down, hay carts for cover.')

M('lowmeadows', 'The Lowmeadows', 'meadow', [
    '11111111111111 | t..t..LEEE..tt',
    '11111111111111 | ......EEEE....',
    '11111111100111 | tttt.ttt..t.tt',
    '11111110000111 | ..........w...',
    '00000000000000 | ...ww..www..ww',
    '00000000000000 | ww..wwww..ww..',
    '00000000000000 | ..www..w.ww...',
    '11100000000111 | t......w.....t',
    '11111111111111 | tt.ttt.tttt.tt',
    '11111000111111 | .....hhh......',
    '11111111011111 | ....PPPPh.....',
    '11111111111111 | t...PPPP...tt.',
], note='Flat river meadow: a winding stream with a ford and two footbridges, hedgerows with gaps on each bank, a cattle pen by the south gate.')

M('elk_meadow', 'Elk Meadow', 'highland', [
    '444444444444 | t..p.LEEE..t',
    '444444444444 | .....EEEE...',
    '444444444444 | .t......p..t',
    '444443444444 | ...........b',
    '222222222234 | .b.....t....',
    '222222CC2C23 | ....t.......',
    '22222223222C | .p......b...',
    'BBBBBB122222 | ............',
    '1111111B1BBB | ..t.....t...',
    'AAA111111111 | ....b.......',
    '000011111111 | PPPP....t...',
    '000011111111 | PPPP......t.',
], note='A highland meadow under an escarpment (4): the cliff runs the width of the map with one gully in the middle and a ramp at the east end.')

M('ashfall_reach', 'Ashfall Reach', 'ash', [
    '11BCC2111111 | .......LEEEd',
    'BBC333211111 | .......EEEE.',
    'B20333301111 | ..h.p..h....',
    'B20033200B11 | ..hh...hh...',
    '1BB2C21BC211 | .....d.....d',
    '11BBBBBC332B | .p......p...',
    'A1111B00303C | ......hh.h..',
    'AA11B20330CB | ......h..h..',
    '00111B2CCCBB | .d..........',
    '0AA11BBB1B1A | ...d....p...',
    '0000111111AA | PPPP........',
    '0000A1111000 | PPPP.....d..',
], note='A town buried in ash: two half-sunk walled houses on drifts (3) poke out of the dunes, their walls the only hard cover.')

M('pyre_field', 'The Pyre Field', 'ash', [
    '111111111111 | ...LEEE.....',
    '111111111111 | ...EEEE..f..',
    '122111122111 | .f.......f..',
    '122111122111 | ............',
    '111114441111 | .....f......',
    '111234443211 | .....f.f....',
    '111114441111 | ............',
    '122111122111 | ..f.....f...',
    '122111122111 | ............',
    '111111111111 | ..c.....c...',
    '111111111111 | ....PPPP....',
    '111111111111 | ....PPPP....',
], note='Rows of pyre platforms (2) round a great pyre mound (4) in the middle of the field.')

M('road_plains_a', 'Crossroads Field', 'plains', [
    '0000A11000 | t.t....LEE',
    '0000A11000 | .......EEE',
    '0000AB1000 | ttt....EE.',
    'AAA0122100 | ....b..ttt',
    '1111233CB1 | ....p.....',
    '111B22CB11 | ..........',
    '0001B100AA | ttt....t..',
    '00AA110000 | .....ttt..',
    '000011A000 | PPPP......',
    '000011A000 | PPPP...t..',
], pool='plains', note='Two raised roads cross at a wayshrine mound (3); hedges box the four fields, and the sides start in opposite corners.')

M('road_plains_b', 'Farm Track', 'wheat', [
    '111111111111 | .t.t....LEEE',
    '111111111111 | ..t.....EEEE',
    '111222211111 | ...........c',
    '100020011111 | .hhh.hh.....',
    '101222011111 | .h....h.c...',
    '100002011111 | .hhhh.h.....',
    '000000000000 | ............',
    '000000000000 | ............',
    '111111111111 | ..c...c..t..',
    '111111111111 | .....t...tt.',
    '111111111111 | PPPP....t...',
    '111111111111 | PPPP...t....',
], pool='plains', note='A sunken farm track (0) runs between the fields; a walled barn on a rise (2) and an orchard flank it.')

M('cooling_fields', 'The Cooling Fields', 'volcanic', [
    '222222222222 | ....LEEE....',
    'CCC222222222 | ....EEEE....',
    'C3320012CB00 | ...lllll..ll',
    'C33201C3CBA0 | ...lll......',
    '000123321000 | ll......lll.',
    '1201C21B0C23 | ...l....l...',
    '231000012334 | ..lll.......',
    'C32101233432 | ....ll......',
    '0000A1221000 | lll..l...lll',
    '11111000A111 | .....ll.....',
    '111111111111 | ....PPPP....',
    '111111111111 | ....PPPP..v.',
], note='Tilted crust plates (up to 4) on cooling lava: every plate is its own little hill, with lava running in the cracks between.')

M('sunken_causeway', 'Sunken Causeway', 'marsh', [
    '11B222222B11 | r..LEEE...r.',
    '11B2222C2B11 | ...EEEE.....',
    '0A0C3333C0A0 | w.w.p..p.w.w',
    '0000CCCC0000 | w.ww....ww.w',
    '00000BB00000 | w.www..www.w',
    '0000AAA00000 | w.ww....ww.w',
    '000000AA0000 | w.ww.p..ww.w',
    '00000BB00000 | w.www..www.w',
    '0000CCCC0000 | w.ww....ww.w',
    '0A0C3333C0A0 | w.w.p..p.w.w',
    '11B2222CCB11 | ...PPPP.....',
    '11B222222B11 | r..PPPP...r.',
], note='An old paved causeway whose middle has sunk under the mere: from each raised end (3) it drops into a drowned stretch (0) among broken arches. Narrow reed fords along the east and west edges are the long way round.')

M('mirefen', 'The Mirefen', 'fen', [
    '22222222222222 | .d...........r',
    '22000220020022 | .....r.w......',
    '22000220001022 | PP.w..........',
    '22010220000022 | PP......w.w...',
    '22202222220222 | PP............',
    '22000001020122 | PP..w.w.......',
    '22100001020022 | ....w....r.wLE',
    '22202222220222 | ............EE',
    '22010220020022 | .....c.w....EE',
    '22000220001022 | ...w..r.....EE',
    '22000220020022 | ...w....w.w...',
    '22222222222222 | r........d....',
], note='Peat cuttings: a grid of raised peat banks (2) between flooded cut trenches (0). The sides start at either end and thread the banks; the trenches are shorter but low and exposed.')

M('fogwater', 'The Fogwater', 'fen', [
    '111111111111 | d..LEEE.....',
    '111111111111 | ...EEEE.....',
    '110000000011 | ...w.www....',
    '100000000001 | .www.wwwwww.',
    '000012210000 | wwww....wwww',
    '000123321000 | www..p..pwww',
    '000123321000 | www......www',
    '000012210000 | wwww....wwww',
    '000000100000 | wwwwww.wwwww',
    '000000100000 | wwwwww.wwwww',
    '111111111111 | ..r.PPPP..r.',
    '111111111111 | d...PPPP....',
], note='A misty mere with a drowned shrine on its island (3): a one-file jetty from the south shore, a line of stepping stones from the north.')

M('bargemans_cairn', "Bargeman's Cairn", 'marsh', [
    '111222222111 | t....ww....t',
    '111222222231 | .....ww....b',
    '111222222221 | ..t..ww.....',
    '111222222111 | ..........t.',
    '111220022111 | PP........EE',
    '111220022111 | PP........EE',
    '111210022111 | PP........LE',
    '111220022111 | PP........EE',
    '111222222111 | ..t.....c...',
    '111222222111 | .....ww.....',
    '111222112111 | t....c.....t',
    '111222222111 | .....ww....t',
], note='A canal lock between two towpaths (2): cross on the upper or lower lock gate, over a moored barge, or down the ladder into the drained lock chamber (0) and out the far side if you can climb.')

M('reed_marsh', 'Reedmarch', 'marsh', [
    '000000000000 | d...LEEE....',
    '000000000000 | ....EEEE....',
    '000000001000 | rrr..rrr.rrr',
    '003210000000 | ..........w.',
    '000000000000 | w.....w.....',
    '000000012300 | ............',
    '010000000000 | r.rrww..rr.r',
    '000000000000 | ........w.w.',
    '000003210000 | .w..........',
    '000000000010 | rr..rrrrr.rr',
    '000010000000 | .....PPPP...',
    '000000000000 | .....PPPP..d',
], note="Thick reed beds wall the marsh into lanes; three fowlers' hides on stilts (3) look over them.")

M('saltmere', 'The Saltmere', 'salt', [
    'aaaaaaaaaaaa | ..LEEEEEEE..',
    'a000a000a000 | .....www....',
    'a000a000a000 | .....www....',
    'aaaaaaaaaaaa | ............',
    'a0BBa000a000 | .w.......hhh',
    'aBcca000a000 | ..b.......ch',
    'aBcBaaaaa0a0 | .........h.h',
    'aaBaa000a000 | .........www',
    'a0aaa000a000 | .........www',
    'aaaaaaaaaaaa | ..PPPPPPPP..',
    'a000a000a000 | .....www....',
    'a000a000a000 | .....www....',
], note='Salt pans: a grid of low rims (½) round sunken pans (0), some still full of brine; a salt heap (2½) in the west and the salt-works shed in the east.')

M('sulphur_springs', 'Sulphur Springs', 'fen', [
    '233334444555 | d....LEyE..v',
    '223333444455 | y.....EEyE..',
    '222333344445 | .y...y.EE...',
    '222233334444 | ......y.....',
    '122223333444 | .......y...y',
    '112222333344 | y...y.......',
    '111222233334 | .....y......',
    '111122223333 | ......y...y.',
    '011112222333 | ...y.......y',
    '001111222233 | .P..y.......',
    '000111122223 | PPP..y...y..',
    '000011112222 | PPPP......yd',
], note='Many small levels: hot-spring terraces step down from the vent (5) in the north-east, each ledge holding a row of sulphur pools.')

M('leech_ford', 'Leech Ford', 'marsh', [
    '111111111111 | d...r.......',
    '111111111111 | ...........r',
    '110022220011 | ..ww....ww..',
    '110023320011 | .rww....ww..',
    '111123220011 | ......t.ww..',
    '110022220011 | ..ww....wwr.',
    '110022221111 | ..wwLEEE....',
    '110022220011 | ..wwEEEEww..',
    '110022220011 | r.ww....ww..',
    '110001000011 | ..www.wwww..',
    '110001000011 | ..www.wwww.d',
    '111111111111 | ..PPPPPPPP..',
], note='An oxbow: the river loops round a raised tongue of land (2). Three fords cross it, and the north end is the dry way round.')

M('mist_trail', 'Mist Trail', 'swamp', [
    '111111111111 | ..LEEE.d....',
    '111111111111 | d.EEEE......',
    '11##B2BB1111 | ..##.......d',
    '11#BB22B##11 | ..#.....##..',
    '11112BB2B#11 | .d.w.....#..',
    '11BB2##B2B11 | .....##....w',
    '11B2B#1B2B11 | .....#......',
    '1##B2B12B1#1 | .##...w...#.',
    '1111B22BB1#1 | ..........#.',
    '11111BB##111 | w...d..##...',
    '111#11111111 | ...#..PPPPd.',
    '111111111111 | ......PPPP..',
], note='A bog riddled with mist-filled sinkholes; an old corduroy trail (2) loops between them, the only dry, high footing.')

M('rotwood', 'Rotwood', 'swamp', [
    '22222##22222 | ...d.##.....',
    '22222##22222 | .....##.d...',
    '22222##22222 | PP...##.....',
    '22222##11111 | PP..d##.....',
    '22222##11111 | PP...##..d..',
    '222222211111 | ..d.........',
    '22222##11111 | PP...##.w.LE',
    '22222##11111 | .....##...EE',
    '22222##11111 | ...d.##d..EE',
    '111111111111 | .........w..',
    '11111##11111 | d.w..##...EE',
    '00000##11111 | .....##..d..',
], note='A gully splits the rotting wood; a fallen trunk bridges it high in the middle (2), and a tangle of roots crosses low in the south. The sides start on either bank.')

M('road_marsh_b', 'Reedbank', 'fen', [
    '2222100000 | LEEE..r.ww',
    '2222100000 | EEEE...ww.',
    '2221000000 | .....r.w..',
    '2220100000 | ...w....r.',
    '2221000000 | ....ww....',
    '2220000100 | .r.w....r.',
    '2221000000 | ......ww..',
    '2220000000 | ...r......',
    '2220000000 | .r....PPPP',
    '2221000000 | ......PPPP',
], pool='marsh', note='A high dyke (2) runs down the west edge; east of it the bank is drowned reeds and mud with three ramps up the dyke.')

M('road_river_a', 'River Bank', 'marsh', [
    '4442211000 | t..LE..www',
    '4442211000 | ...EE..www',
    '4432211000 | ...EE.rwww',
    '4442211000 | .t.EE....w',
    '4442211000 | ..t....c.w',
    '4442211000 | .....b...w',
    '4442211000 | t..PP..www',
    '4432211000 | ...PP.rwww',
    '4442211000 | ...PP..www',
    '4442211000 | .t.PPr.www',
], pool='riverbank', note='A strip of bank under a wooded bluff (4) with two stairs up it; a landing stage juts into the river midway, the only flat ground by the water.')

M('road_river_b', 'Mill Race', 'plains', [
    '111111111111 | t...LEEE...t',
    '111111111111 | ....EEEE....',
    '222221111111 | wwww.......t',
    '222220021111 | wwww.hh.....',
    '222220021111 | wwww.hhc....',
    '222222221111 | wwww........',
    '222220010010 | wwww.ww.ww.w',
    '111111111111 | ..t.........',
    '000000000000 | c...PPPP..t.',
    '000000000000 | ....PPPP....',
], pool='riverbank', note='A watermill: the mill pond is held up by a dam (2) one tile wide; below it the race runs east under two footbridges, past the mill house and its wheel.')

M('elderwood', 'The Elderwood', 'deepwood', [
    '444444444444 | ....LEEE....',
    '444444444444 | ....EEEE...t',
    '444444444444 | t...........',
    '444344443444 | ..t..t....t.',
    '222222222222 | .........t..',
    '222222122222 | .t.........t',
    '000000000000 | ....p..p....',
    '000000000000 | .....kp....t',
    '000000000100 | t....p......',
    '221222222222 | ...t........',
    '222223222222 | ........t...',
    '222222222222 | ............',
    '222222222222 | t.PPPPt...t.',
    '222222222222 | ..PPPP......',
], note='Ancient roots hold the wood in tiers: a high root shelf (4) to the north, a sunken glade (0) with a standing-stone ring in the middle, a lower shelf (2) to the south. Each drop has two or three root stairs.')

M('greatwood', 'The Greatwood', 'forest', [
    '00000000000000 | t..t.LEEE...t.',
    '00111000000000 | .t...EEEE....t',
    '00111100000000 | ..............',
    '01111100000000 | t.....t.....t.',
    '00111100000000 | .t.....t.....t',
    '00111000000000 | .....t.....t..',
    '00000000000000 | t..t..b.....t.',
    '00000000011110 | .t..t.....t..t',
    '00000000012221 | .....t.....t..',
    '00000000120001 | .........thhh.',
    '00000000120202 | .......t..h.h.',
    '00000000122221 | .....t..t..f..',
    '00000000012221 | PPPP..t..t....',
    '00000000011110 | PPPPt..t.....t',
], note='Old forest standing in even ranks of trunks, broken by five clearings; a ruined hunting lodge on a rise (2) in the south-east is the strongpoint.')

M('road_forest_a', 'Forest Road', 'forest', [
    '2220000222 | t..LEEE..t',
    '2220000222 | ...EEEE.t.',
    '2221AA1222 | .t........',
    '2221A01222 | ........t.',
    '2222002222 | t..c......',
    'B000110001 | .www..ww..',
    '2222002222 | .t......t.',
    '2221A01222 | ........t.',
    '2220000222 | t..PPPP...',
    '2220000222 | ...PPPP..t',
], pool='forest', note='A road sunk in a cutting between wooded banks (2), crossing a brook on a little bridge; the banks can be climbed at four places and the brook waded on its stones.')

M('glass_hollow', 'Glass Hollow', 'glass', [
    '111112222211 | ............',
    '111120000211 | .....LEEE...',
    '111120000021 | ..k..E..kE..',
    '111200220021 | ....Ek...E..',
    '111201232002 | .......k....',
    '111200220021 | .........k..',
    '111120010021 | ............',
    '111110000211 | ......k.....',
    '111112222211 | k...........',
    '111111111111 | ............',
    '111111111111 | PPPP.......k',
    '111111111111 | PPPP.....k..',
], note='A crater of fused glass: a raised rim (2) broken in three places round a glassy floor (0), with a lightning-fused spire (3) in the middle.')

M('ember_gallery', 'Ember Gallery', 'volcanic', [
    '############## | ##############',
    '##1####3####1# | ##.####.####.#',
    '11133333333111 | .....f..f.....',
    '11233333333211 | .........v....',
    '11111111111111 | PP..........LE',
    '00000000000000 | lll.lllll.ll.l',
    '00000000000000 | lll.lllll..l.l',
    '11111111111111 | PP..........EE',
    '11111111111111 | PP....b....bEE',
    '11111111111111 | PP.b........EE',
    '#1###1###1###1 | #.###.###.###.',
    '############## | ##############',
], note='A lava tube: a channel of lava runs its length with four crossing points, and a long gallery ledge (3) hangs along the north wall. The sides start at either end.')

M('snowmelt_tarn', 'Snowmelt Tarn', 'snow', [
    '115555552222 | .i.LEEE...i.',
    '115555551112 | ...EEEE.....',
    '115555543111 | i...........',
    '111111112111 | ..........b.',
    '111111121111 | ..i.........',
    '000000020012 | ...w.w......',
    '000000002222 | ...w.ww.i..b',
    '000000000222 | ..w.www.....',
    '000000000011 | ...w.ww....i',
    '000000000011 | ...w.w......',
    '000000000011 | i...........',
    '000000000011 | ..PPPPPPPP..',
], note='A glacier tongue (5) ends in an ice cliff over a meltwater tarn; one stair comes down its east end, and the tarn is crossed on a line of ice floes. A moraine ridge (2) curls round the east.')

M('frostmarch', 'The Frostmarch', 'snow', [
    '11111111111111 | .....LEEE.....',
    '11111111111111 | .....EEEE.i...',
    '11111111111111 | .....i........',
    '11111111111111 | ............b.',
    '11111111111111 | ..............',
    '11432114321111 | ..............',
    '11111111111432 | ..............',
    '00000000001100 | i........i....',
    '00000000000000 | ....i........i',
    '11111111111111 | ..............',
    '11111111111111 | .b....b.PPPP..',
    '11111111111111 | ........PPPP..',
], note='Three ruined border towers (4), each climbed by a single step-stone, stand along a frozen ditch (0); the sides meet across the ditch.')

M('obsidian_terraces', 'Obsidian Terraces', 'obsidian', [
    '00022244433111 | ..............',
    '00022244443111 | ............k.',
    '00012244433111 | PP.....k......',
    '00022244433111 | PP............',
    '00022234433111 | PP........k...',
    '00022244433211 | PP..k.......LE',
    '00022244433111 | .k..........EE',
    '00022244433111 | ............EE',
    '00022244443111 | .......k....EE',
    '00012244433111 | .............k',
    '00022234433211 | ..............',
    '00022244433111 | ..............',
], note='Bands of black glass step up from the west (0) to a crest (4) and down to the east (1), every step a sheer face with two narrow stairs.')

M('molten_run', 'Molten Run', 'volcanic', [
    '11100022222222 | ...lll......LE',
    '11122222222222 | .........f..EE',
    '11111000222222 | .....lll...bEE',
    '11111000222222 | v....lll....EE',
    '11111111112222 | ..............',
    '11111110002222 | .......lll....',
    '11111111000022 | PP......llll..',
    '11111111100022 | PP.......lllb.',
    '11111111110002 | PP........lll.',
    '11111111110000 | PP........llll',
], note='A lava river runs corner to corner. A basalt bridge (2) crosses it at the top; lower down, a line of cooling crust rafts (1) makes a second crossing.')

M('vent_of_the_dead', 'Vent of the Dead', 'volcanic', [
    '000000000000 | ....LEEE..d.',
    '000A0000A000 | ....EEEE....',
    '000A11111A00 | d...g..g....',
    '00A12222BA00 | ...g........',
    '00ABC333CBA0 | .....v......',
    '0ABC3##3CBA0 | ....v##.....',
    '0ABC3##3C1A0 | .....##v.g..',
    '0A1C333C1A00 | ..g...v.g...',
    '00AB2222BA00 | ............',
    '00A11111A000 | ...g..g....d',
    '000A0000A000 | ....PPPP....',
    '000000000000 | .d..PPPP....',
], note='A graveyard round a smoking vent: the vent is a hole in the ground ringed by a hot rim (3) of steam vents, with rings of graves below it.')

M('quicklime_pits', 'Quicklime Isle', 'quarry', [
    '000000000000 | wwwwwwwwwwww',
    '033333333330 | w.fLEEEE.f.w',
    '033300333330 | w.....EEfE.w',
    '033000333330 | w...x......w',
    '032100333330 | w..........w',
    '033333333330 | w.....c..c.w',
    '033333300330 | w.f........w',
    '033333000330 | w......x...w',
    '033332100120 | w..........w',
    '033333332230 | wb.........w',
    '000000011110 | wwwwwwwPPPP.',
    '000000011110 | wwwwwwwPPPP.',
], note='A quarry island ringed by water: lime kilns stand on the plateau (3), two pits are cut into it, and the only landing is a stair up from the south-east jetty.')

M('the_sump', 'The Sump', 'cave', [
    '#44444##222# | #.LEEE##.k.#',
    '#44444332222 | #.EEEE......',
    '#4444##2222# | #.k..##..c.#',
    '#43###22222# | #..###.....#',
    '##2###11112# | ##.###.....#',
    '##1#00000011 | ##.#wwwww...',
    '#1000000001# | #...wwwww..#',
    '#0000000000# | #..wwwww...#',
    '##000000000# | ##..www....#',
    '#0000000000# | #.b......c.#',
    '#0000000000# | #..PPPP....#',
    '##00000000## | ##..PPPP..##',
], note='Three caves round a flooded sump: a high west chamber (4) with a narrow stair down, a middle-height east chamber (2), and the low south cave by the water. A crawl joins the two upper caves.')

M('road_ruins_b', 'Chapel Yard', 'ruins', [
    '1100000001 | ..hhhhhhh.',
    '1101111101 | ..hEELEEh.',
    '1101111101 | ..hEEE..h.',
    '1111111101 | ...p...ph.',
    '1101111111 | ..h.p.....',
    '1101111101 | ..h.....h.',
    '0000000000 | ..hhh.hhh.',
    '0000000000 | .g..g..g..',
    '0000000000 | g.PPPP.g.g',
    '0000000000 | ..PPPP.g..',
], pool='ruins', note='A roofless chapel on its rise (1): one door, two broken windows and the walls themselves for climbers; a graveyard below the door.')

M('road_highland_b', 'Switchback', 'stone', [
    '6666666666 | n..LEEE..d',
    '6666666666 | ...EEEE...',
    '4444445555 | ..........',
    '4444445555 | ..b.d.....',
    '4444445555 | ..........',
    '3332221111 | .......d..',
    '3332221111 | .....b....',
    '3332221111 | ..........',
    '0000000000 | ..........',
    '0000000000 | ........b.',
    '0000000000 | .b..PPPP..',
    '0000000000 | ....PPPP..',
], pool='highland', note='A mountain road in three legs: up from the valley floor (0) along the east, back west along a ledge (1 to 3), east again to the top (6). Climbers can cut the corners where a drop is only 2.')

M('road_volcanic_b', 'Cinder Flats', 'volcanic', [
    '00AAAA000000 | ........LEEE',
    '0ABBBA000000 | ......v.EEEE',
    '0AB22BAAAAA0 | ...........v',
    'AB2#2BA1BBA0 | ...#...b....',
    '0AB22BAB22BA | ............',
    '0ABBBAB2#2BA | v.......#...',
    '000ABBBB22BA | ..b.........',
    '000122BBB1A0 | PPP......b..',
    '00012#2BAAA0 | PPP..#......',
    '000122BA0000 | PvP.......v.',
], pool='volcanic', note='Flat cinder ground broken by three cinder cones, each a rim (2) round a smoking crater hole; the sides start in opposite corners.')
