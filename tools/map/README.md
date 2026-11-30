# Map tools

The 126 hand-drawn battle maps and dungeon floors are drawn here and installed into `game/data/maps.js`. The rules for what a map may be are in the design doc `design/battle_map_rules.md` (in the claude.ai Project).

- `hand_battle.py`, `hand_dungeon.py`: the maps, one `M(...)` call each, drawn as rows of `'heights | marks'`.
- `handlib.py`: the format, the checks and the JavaScript writer. Its docstring lists every height and mark character.
- `hand_maps.py`: the command line.
- `install.sh`: builds the block and puts it in `game/data/maps.js` (replacing the old block). `GAME_DIR` overrides the game folder.
- `shoot.js`, `sheet.py`: screenshots of maps at phone width (420 px; `W=360` for a narrow phone), and contact sheets of 12.
- `aicheck.js`: six AI enemies against six idle units on each map, both ways round.

## Heights
`0`-`9` flat tiles, `X` a flat tile at 10 (only on a map marked `tall=True`), `A`-`J` steep slopes at 0.5 to 9.5 (1 level a tile), `a`-`j` flat half blocks at 0.5 to 9.5, `K`-`T` and `k`-`t` gentle slopes at 0.25 to 9.25 and 0.75 to 9.75 (half a level a tile: `K k L l M` climbs from 0 to 2½), `#` a void. Steps follow `game/data/terrain.js`: edges that meet within half a level are free; a step over half a level up to 1 is a ledge (costs a move to climb); over 1 and under 2 is a short cliff (Jump 2 only); 2 or more is a cliff.

## Workflow
```
cd tools/map
python3 hand_maps.py --report            # every map must show no errors
python3 hand_maps.py --preview gallows   # one map as text, heights after the wall pass
./install.sh                             # writes the block into game/data/maps.js
cd ../../tests && node tmaps.js                    # then the map tests; tdungeon and tledge run in the browser
node serve.js &                                     # serve the game on port 8766 for the browser tools
cd ../tools/map && NODE_PATH=$(npm root -g) node shoot.js /tmp/shots gallows_hill
```
