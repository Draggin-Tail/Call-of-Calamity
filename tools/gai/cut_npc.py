# Cut the named characters' board art (2026-12-05) into sheets: game/sprites/gai/npc/<id>.png.
# Same steps as cut.py, but no team tint: named people keep their own colours, so one sheet serves both teams.
# Each upload holds four people (2x2), each as a front figure (facing down-left) and a back figure.
# Usage: python3 tools/gai/cut_npc.py game   (reads the uploads in /mnt/user-data/uploads/)
import sys, os
import numpy as np
from PIL import Image
exec(open(os.path.join(os.path.dirname(__file__), 'cut.py')).read().split("T1=['squire'")[0])   # key, segs, pose, sheet, ...
U = '/mnt/user-data/uploads/'; OUT = sys.argv[1]
blue = lambda im: im   # sheet() tints 'ally' with blue(); named people keep their colours
SHEETS = [('73f261af-image.png', ['ilvane', 'thorne', 'crane', 'agathe']),
          ('1f26c865-image.png', ['voss', 'harrow', 'osric', 'corisande']),
          ('12a0bebe-image.png', ['old_standard', 'hask', 'wil', 'brielle']),
          ('e4b22739-image.png', ['harte', 'teodor', 'marsh', 'vell'])]
BACK_FACES_RIGHT = ['hask']   # sheet() wants the back figure facing up-right; the others were drawn facing up-left
os.makedirs(OUT + '/sprites/gai/npc', exist_ok=True)
for src, names in SHEETS:
    figs = figures(U + src)
    assert len(figs) == 8, (src, [f.shape for f in figs])
    scale = 54 / sorted(f.shape[0] for f in figs)[4]
    for i, n in enumerate(names):
        front, back = figs[2 * i], figs[2 * i + 1]
        if n not in BACK_FACES_RIGHT: back = np.ascontiguousarray(back[:, ::-1])
        s = min(scale, 58 / front.shape[1], 58 / back.shape[1], 58 / front.shape[0])
        sheet(front, back, s, 'ally').quantize(128, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE).save(OUT + '/sprites/gai/npc/' + n + '.png', optimize=True)
        print(n, front.shape, back.shape, round(s, 3))
