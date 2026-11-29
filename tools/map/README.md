# Map tools

The 126 hand-drawn battle maps and dungeon floors are drawn here and installed into `game/data/maps.js`. The rules for what a map may be are in the design doc `design/battle_map_rules.md` (in the claude.ai Project).

- `hand_battle.py`, `hand_dungeon.py`: the maps, one `M(...)` call each, drawn as rows of `'heights | marks'`.
- `handlib.py`: the format, the checks and the JavaScript writer. Its docstring lists every height and mark character.
- `hand_maps.py`: the command line.
- `install.sh`: builds the block and puts it in `game/data/maps.js` (replacing the old block). `GAME_DIR` overrides the game folder.
- `shoot.js`, `sheet.py`: screenshots of maps at phone width, and contact sheets of 12.
- `aicheck.js`: six AI enemies against six idle units on each map, both ways round.

## Heights
`0`-`9` flat tiles, `X` a flat tile at 10 (only on a map marked `tall=True`), `A`-`J` slope tiles at 0.5 to 9.5, `#` a void. Steps follow `game/data/terrain.js`: edges that meet within half a level are free, anything more is a ledge that needs Jump and costs a move to climb.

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
