#!/usr/bin/env python3
"""Builds every hand-drawn map in hand_battle.py and hand_dungeon.py (format, checks and writer in handlib.py).
Usage:  python3 hand_maps.py > out.js       the block for data/maps.js (install.sh puts it in place)
        python3 hand_maps.py --preview <id>  prints a map as ASCII with heights after the wall pass
        python3 hand_maps.py --report        prints the checks and the walk report for every map"""
import sys
from handlib import MAPS, ascii_, js
import hand_battle  # noqa: F401  (the battle maps)
import hand_dungeon  # noqa: F401  (the dungeon floors)

if __name__ == '__main__':
    bad = [m for m in MAPS if m['err']]
    if '--preview' in sys.argv:
        only = sys.argv[sys.argv.index('--preview') + 1]
        for m in MAPS:
            if only in m['mid']: print(ascii_(m)); print('ERRORS', m['err']) if m['err'] else None; print()
        sys.exit(0)
    if '--report' in sys.argv:
        for m in MAPS: print(f"{m['mid']:34s} {m['W']}x{m['H']} {'sym ' if m['sym'] else 'asym'} {m['rep']} {m['err'] or ''}")
        print(len(MAPS), 'maps,', len(bad), 'with errors'); sys.exit(1 if bad else 0)
    if bad:
        for m in bad: print(m['mid'], m['err'], file=sys.stderr)
        sys.exit(1)
    print("  // ---- Map pass 2: hand-drawn maps, built by tools/map/hand_maps.py (edit the tool, not this block). They replace the generated maps of the same ids above."
          " Maps marked asym: true are not rotation symmetric on purpose; each side's spawns are on one level. ----")
    print("  const grid3h = window.__grid3 || ((rows) => rows.map(r => r.split('').map(Number)));")
    for m in MAPS: print(js(m))
    print(f'  // {len(MAPS)} hand-drawn maps')
