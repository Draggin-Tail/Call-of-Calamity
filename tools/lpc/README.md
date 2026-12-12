# LPC board sprites

`looks.json` is the design of every class (male and female) and named character: which LPC layers, in which colours.
`build.py` turns it into the sheets in `game/sprites/lpc/`, and writes the matching `CREDITS.csv`.

    git clone --depth 1 https://github.com/liberatedpixelcup/Universal-LPC-Spritesheet-Character-Generator /tmp/lpc
    python3 tools/lpc/build.py /tmp/lpc     # needs Pillow and numpy

The shipped sheets were built from commit 5062450 of the generator.
