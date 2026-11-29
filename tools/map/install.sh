#!/bin/sh
# Regenerate the hand-drawn block and put it into game/data/maps.js just before the wallsPass comment, replacing the old block.
# GAME_DIR overrides the game folder (default: ../../game from here). The checks must pass first (hand_maps.py --report).
set -e
cd "$(dirname "$0")"
GAME_DIR="${GAME_DIR:-$(cd ../../game && pwd)}"
OUT="$(mktemp)"
python3 hand_maps.py > "$OUT"
GAME_DIR="$GAME_DIR" OUT="$OUT" python3 - <<'PY'
import os
p = os.environ['GAME_DIR'] + '/data/maps.js'; s = open(p).read(); blk = open(os.environ['OUT']).read()
A = '  // ---- Map pass 2: hand-drawn maps'; B = "  // ---- Stone walls ('h' props) are real walls"
if A in s:
    i = s.index(A); j = s.index(B); s = s[:i] + s[j:]
j = s.index(B); s = s[:j] + blk + '\n' + s[j:]
open(p, 'w').write(s); print('installed', blk.count('window.GAME_DATA.maps.'), 'maps')
PY
rm -f "$OUT"
