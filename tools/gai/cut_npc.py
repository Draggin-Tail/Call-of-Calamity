# Cut the named characters' board art (2026-12-05) into sheets: game/sprites/gai/npc/<id>.png.
# Same steps as cut.py, but no team tint: named people keep their own colours, so one sheet serves both teams.
# Each upload holds four people (2x2), each as a front figure (facing down-left) and a back figure.
# Usage: python3 tools/gai/cut_npc.py game   (reads the uploads in /mnt/user-data/uploads/)
import sys, os
import numpy as np
from PIL import Image
from scipy import ndimage
exec(open(os.path.join(os.path.dirname(__file__), 'cut.py')).read().split("T1=['squire'")[0])   # key, segs, pose, sheet, ...
U = '/mnt/user-data/uploads/'; OUT = sys.argv[1]
blue = lambda im: im   # sheet() tints 'ally' with blue(); named people keep their colours
SHEETS = [('73f261af-image.png', ['ilvane', 'thorne', 'crane', 'agathe']),
          ('1f26c865-image.png', ['voss', 'harrow', 'osric', 'corisande']),
          ('12a0bebe-image.png', ['old_standard', 'hask', 'wil', 'brielle']),
          ('e4b22739-image.png', ['harte', 'teodor', 'marsh', 'vell']),
          ('51ac4e47-image.jpg', ['tobb', 'wen', 'dov', 'ysolde']),
          ('a3e5cbdf-image.jpg', ['rook', 'kit', 'nell', 'tobin']),
          ('b0ea99f7-image.jpg', ['aldo', 'aldric', 'corley', 'maren'])]
BACK_FACES_RIGHT = ['hask', 'tobb', 'wen', 'aldo', 'aldric']   # sheet() wants the back figure facing up-right; the others were drawn facing up-left
FRONT_FACES_RIGHT = ['tobb', 'wen', 'rook', 'kit', 'nell', 'tobin', 'aldo', 'aldric', 'corley', 'maren']   # and the front facing down-left

# JPG sheets have soft edges and purple clothes close to the background, so they are keyed by distance from the background colour,
# and the figures are found as blobs (bows and lutes leave too little gap to split by columns).
def key_jpg(path):
    a = np.asarray(Image.open(path).convert('RGB')).astype(np.float32)
    ref = np.median(np.concatenate([a[:6].reshape(-1, 3), a[-6:].reshape(-1, 3)]), 0)
    d = np.sqrt(((a - ref) ** 2).sum(2)); bg = d < 70
    bg |= ndimage.binary_dilation(bg, iterations=2) & (d < 150)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    fringe = ndimage.binary_dilation(bg, iterations=3) & ~bg & (r > g * 1.8 + 15) & (b > g * 1.8 + 15)
    a[fringe] = (34, 22, 28)   # the leftover magenta rim becomes outline
    return np.dstack([a, np.where(bg, 0, 255)]).clip(0, 255).astype(np.uint8)
def figures_jpg(path):
    A = key_jpg(path); lab, n = ndimage.label(A[..., 3] > 0, structure=np.ones((3, 3)))
    size = np.bincount(lab.ravel()); size[0] = 0; boxes = ndimage.find_objects(lab)
    mid = lambda i: ((boxes[i - 1][0].start + boxes[i - 1][0].stop) / 2, (boxes[i - 1][1].start + boxes[i - 1][1].stop) / 2)
    big = list(np.argsort(size)[::-1][:8]); own = {i: [i] for i in big}
    for j in range(1, n + 1):   # loose bits (an arrow tip, a flower) join the nearest figure
        if j not in own and size[j] >= 30: own[min(big, key=lambda i: sum((p - q) ** 2 for p, q in zip(mid(i), mid(j))))].append(j)
    big.sort(key=lambda i: (mid(i)[0] > A.shape[0] / 2, mid(i)[1])); out = []
    for i in big:
        m = np.isin(lab, own[i]); ys = np.where(m.any(1))[0]; xs = np.where(m.any(0))[0]
        B = A.copy(); B[..., 3] = np.where(m, A[..., 3], 0); out.append(B[ys[0]:ys[-1] + 1, xs[0]:xs[-1] + 1])
    return out
os.makedirs(OUT + '/sprites/gai/npc', exist_ok=True)
for src, names in SHEETS:
    figs = figures_jpg(U + src) if src.endswith('.jpg') else figures(U + src)
    assert len(figs) == 8, (src, [f.shape for f in figs])
    scale = 54 / sorted(f.shape[0] for f in figs)[4]
    for i, n in enumerate(names):
        front, back = figs[2 * i], figs[2 * i + 1]
        if n in FRONT_FACES_RIGHT: front = np.ascontiguousarray(front[:, ::-1])
        if n not in BACK_FACES_RIGHT: back = np.ascontiguousarray(back[:, ::-1])
        s = min(scale, 58 / front.shape[1], 58 / back.shape[1], 58 / front.shape[0])
        sheet(front, back, s, 'ally').quantize(128, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE).save(OUT + '/sprites/gai/npc/' + n + '.png', optimize=True)
        print(n, front.shape, back.shape, round(s, 3))
