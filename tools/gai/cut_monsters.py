# Cut the monster and summon art (2026-11-29) into board sheets and portraits. Same steps as cut.py, but no team tint:
# monsters keep their own colours, so one sheet serves both teams (game/sprites/gai/mon/<id>.png).
# Usage: python3 tools/gai/cut_monsters.py game   (reads the uploads in /mnt/user-data/uploads/)
import sys, os
import numpy as np
from PIL import Image
exec(open(os.path.join(os.path.dirname(__file__), 'cut.py')).read().split("T1=['squire'")[0])   # key, segs, pose, sheet, ...
U = '/mnt/user-data/uploads/'; OUT = sys.argv[1]
blue = lambda im: im   # sheet() tints 'ally' with blue(); monsters keep their colours
A = key(U + '65bf76d6-image.png'); M = A[..., 3] > 0
def split(x0, x1, y0, y1):   # split one merged segment at its emptiest column
    c = M[y0:y1, x0:x1].sum(0); m = x0 + 40 + int(np.argmin(c[40:-40])); return [(x0, m), (m, x1)]
def fig(x0, x1, y0, y1):
    sub = A[y0:y1, x0:x1]; m = sub[..., 3] > 0; ys = np.where(m.sum(1) > 2)[0]; xs = np.where(m.sum(0) > 2)[0]
    return sub[ys[0]:ys[-1] + 1, xs[0]:xs[-1] + 1]
R = [(29, 245), (276, 461), (492, 706), (729, 952), (965, 1226)]
cols = {0: [(21, 173), (186, 319), (344, 472), (492, 609), (645, 764), (786, 898), (906, 1009), (1033, 1145), (1159, 1244)],
        1: [(17, 177), (188, 326), (342, 495), (506, 623), (638, 811), (819, 975), (985, 1111), (1127, 1243)],
        2: [(26, 163), (183, 311), (348, 483), (499, 602), (635, 794), (801, 950), (967, 1115), (1126, 1244)],
        3: [(16, 170), (187, 329), (345, 624)] + split(643, 942, 729, 952) + [(946, 1103), (1112, 1244)],
        4: split(11, 605, 965, 1226) + [(656, 840), (865, 1050)]}
F = {r: [fig(a, b, *R[r]) for a, b in cols[r]] for r in cols}
mirror = lambda a: np.ascontiguousarray(a[:, ::-1])
# (id, front, back, target height): one front-only figure uses its mirror as the back
SET = [('spirit_warder', F[0][0], F[0][1], 46), ('dread_wraith', F[0][2], F[0][3], 52), ('skeleton', F[0][4], mirror(F[0][4]), 50),
       ('skeleton_archer', F[0][6], F[0][5], 50), ('bone_golem', F[0][7], F[0][8], 60),
       ('dire_wolf', F[1][0], F[1][1], 44), ('cave_bear', F[1][2], F[1][3], 52), ('giant_spider', F[1][4], F[1][5], 40), ('ghoul', F[1][6], F[1][7], 50),
       ('banshee', F[2][0], F[2][1], 52), ('bone_archer', F[2][2], F[2][3], 50), ('fire_elemental', F[2][4], F[2][5], 54), ('stone_golem', F[2][6], F[2][7], 60),
       ('storm_elemental', F[3][0], F[3][1], 54), ('drake_whelp', F[3][2], mirror(F[3][2]), 50), ('basilisk', F[3][3], F[3][4], 46), ('maw_horror', F[3][5], F[3][6], 50),
       ('elder_drake', F[4][0], F[4][1], 60), ('barrow_king', F[4][2], F[4][3], 58)]
os.makedirs(OUT + '/sprites/gai/mon', exist_ok=True)
for n, fr, bk, T in SET:
    s = min(T / fr.shape[0], 58 / fr.shape[1], 58 / bk.shape[1])
    sheet(fr, bk, s, 'ally').quantize(128, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE).save(OUT + '/sprites/gai/mon/' + n + '.png', optimize=True)
# portraits (128px), cut like the class busts
Q = [(0, 0, .5, .5), (.5, 0, 1, .5), (0, .5, .5, 1), (.5, .5, 1, 1)]
P = [('0f9530a7-image.png', ['storm_elemental', 'drake_whelp', 'basilisk', 'maw_horror']), ('6b105861-image.png', ['dire_wolf', 'cave_bear', 'giant_spider', 'ghoul']),
     ('a4448c61-image.png', ['banshee', 'bone_archer', 'fire_elemental', 'stone_golem']), ('c6c711e7-image.png', ['spirit_warder', 'dread_wraith', 'skeleton', 'skeleton_archer']),
     ('6b4d4ea6-image.png', [('elder_drake', (0, 0, .5, 1)), ('barrow_king', (.5, 0, 1, 1))]), ('4e0d6a0c-image.png', [('bone_golem', (0, 0, 1, 1))])]
for f, items in P:
    A2 = key(U + f); H, W = A2.shape[:2]
    if isinstance(items[0], str): items = list(zip(items, Q))
    for n, (a, b, c, d) in items:
        x0, y0, x1, y1 = int(a * W), int(b * H), int(c * W), int(d * H)
        im = Image.fromarray(A2[y0 + 4:y1 - 4, x0 + 4:x1 - 4]); s = min(im.size)
        im = im.crop(((im.width - s) // 2, 0, (im.width - s) // 2 + s, s)).resize((128, 128), Image.LANCZOS)
        im.quantize(128, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE).save(OUT + '/portraits_gai/' + n + '.png', optimize=True)
