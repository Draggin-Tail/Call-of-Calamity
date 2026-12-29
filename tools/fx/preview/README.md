# Skill effect previews

Animated sheets of every planned skill effect, drawn with the game's own sprites and scale (Project doc `design/vfx_overhaul.md`). The game does not load anything here.

    PVFX=<unzipped PVFX Foundry pack> BRACKEYS=<unzipped brackeys_vfx_bundle> OUT=<folder> python3 s1.py

- `eng.py` the renderer, `tab.py` shorthands, `cast.py` the casting particles, `s1.py` to `s12.py` the sheets (needs Pillow, numpy).
- `export.py` turns the sheets into draft recipes (`rx.json`) for `game/fx_recipes.js`: times round the hit, places in tile radii. Run it from this folder, then tidy each recipe by hand.
