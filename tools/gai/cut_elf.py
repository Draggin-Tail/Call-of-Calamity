# Cut the wood elf class art (2026-12-10) into game/sprites/gai/wood_elf/<team>/<key>.png and game/portraits_gai/wood_elf/<key>.png.
# Keys follow the human art: the class id for the first art (men, except enchanter and druid), <class>_f / <class>_m for the other sex.
# Each upload holds four classes: sprite sheets are 4x2 figures (front facing down-left, then back facing up-right), portrait sheets 2x2.
# Weapons are warmed before the team tint (the boxes below, in sheet pixels), so steel stays steel for both teams.
# Still to come: the sprites for wizard, necro, enchanter and bard (add them to SPRITES, then to RACE_ART in game/portraits.js).
# Usage: python3 tools/gai/cut_elf.py game   (reads the uploads in /mnt/user-data/uploads/; needs scipy)
import sys, os
import numpy as np
from PIL import Image
from scipy import ndimage
G = sys.argv[1]; U = '/mnt/user-data/uploads/'
here = os.path.dirname(os.path.abspath(__file__))
exec(open(os.path.join(here, 'cut.py')).read().split("T1=['squire'")[0].replace("OUT=sys.argv[1]", "OUT=None"))   # key, sheet, pose, blue, tint
src = open(os.path.join(here, 'cut_npc.py')).read()
exec("def key_jpg" + src.split("def key_jpg")[1].split("def figures_jpg")[0])

GROUPS = [['squire', 'scout', 'acolyte', 'apprentice'], ['warrior', 'sentinel', 'bulwark', 'rogue'], ['monk', 'berserker', 'archer', 'marksman'],
          ['tracker', 'cleric', 'druid', 'shaman'], ['wizard', 'necro', 'enchanter', 'bard']]
BASE_F = {'enchanter', 'songweaver', 'druid'}
name = lambda c, sex: c if (sex == 'f') == (c in BASE_F) else c + '_' + sex

entry_m = [(45, 222, 140, 292), (530, 202, 610, 265), (55, 622, 115, 668), (545, 566, 592, 608)]   # swords and maces
entry_f = entry_m
axes = [(710, 235, 792, 325), (1178, 235, 1256, 322), (712, 622, 800, 692), (1198, 615, 1242, 652)]
staves = [(236, 52, 268, 112), (396, 66, 428, 122), (710, 250, 768, 300), (1200, 248, 1248, 292)]
rogue = [(718, 598, 775, 660), (838, 625, 898, 678), (1056, 628, 1096, 692), (1188, 612, 1238, 652)]
SPRITES = {  # (sex, group): (upload, weapon boxes)
    ('m', 0): ('e19f87da-image.jpg', entry_m), ('f', 0): ('936cafa2-image.png', entry_f),
    ('m', 1): ('e8c39d24-image.jpg', [(42, 222, 142, 292), (528, 202, 608, 264), (695, 258, 752, 314), (1196, 232, 1240, 268), (52, 622, 112, 668), (540, 620, 575, 650)] + rogue),
    ('f', 1): ('64377b0c-image.jpg', [(58, 218, 108, 252), (95, 242, 140, 280), (135, 268, 185, 304), (175, 290, 240, 325), (538, 208, 592, 262), (693, 258, 752, 318), (1192, 232, 1248, 264)] + rogue),
    ('m', 2): ('3fb7cee2-image.jpg', axes), ('f', 2): ('9390274e-image.jpg', axes),
    ('m', 3): ('61e3d7f7-image.jpg', staves), ('f', 3): ('7675ef83-image.jpg', staves)}
PORTRAITS = {('m', 0): 'be75ca7c', ('f', 0): 'f9210a1c', ('m', 1): 'c97dacda', ('f', 1): '0359e6ac', ('m', 2): '207cd4fd', ('f', 2): '9f624f0f',
             ('m', 3): '3b90d6ec', ('f', 3): '352e931e', ('m', 4): '6877be89', ('f', 4): 'ba14eb7f'}
OUTLINE = (34, 22, 28)

def save(im, path):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    im.quantize(128, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE).save(path, optimize=True)

for (sex, g), (upload, boxes) in SPRITES.items():
    A = key_jpg(U + upload); H, W = A.shape[:2]
    r, gr, b = [A[..., i].astype(float) for i in range(3)]
    mx = np.maximum(np.maximum(r, gr), b); mn = np.minimum(np.minimum(r, gr), b)
    box = np.zeros((H, W), bool)
    for x0, y0, x1, y1 in boxes: box[y0:y1, x0:x1] = True
    steel = box & (b >= r) & (b >= gr - 4) & (mx - mn < 130) & (mx > 40) & (A[..., 3] > 0)
    for i, k in enumerate((1.0, .97, .92)): A[..., i] = np.where(steel, mx * k, A[..., i])
    r, gr, b = [A[..., i].astype(float) for i in range(3)]
    rim = ndimage.binary_dilation(A[..., 3] == 0, iterations=7) & (A[..., 3] > 0) & (r > gr * 1.2 + 12) & (b > gr * 1.1 + 8)   # pink edges
    speck = (A[..., 3] > 0) & (r > 90) & (b > 90) & (gr < r * .45) & (gr < b * .45)
    A[rim | speck, :3] = OUTLINE
    figs = []
    for row in range(2):
        for col in range(4):
            sub = A[row * H // 2:(row + 1) * H // 2, col * W // 4:(col + 1) * W // 4].copy()
            lab, _ = ndimage.label(sub[..., 3] > 0); size = np.bincount(lab.ravel()); size[0] = 0
            keep = np.isin(lab, np.where(size >= 60)[0]); ys = np.where(keep.any(1))[0]; xs = np.where(keep.any(0))[0]
            sub[..., 3] = np.where(keep, 255, 0); figs.append(sub[ys[0]:ys[-1] + 1, xs[0]:xs[-1] + 1])
    scale = 54 / sorted(f.shape[0] for f in figs)[4]
    for i, c in enumerate(GROUPS[g]):
        for team in ('ally', 'enemy'):
            save(sheet(figs[2 * i], figs[2 * i + 1], scale, team), f'{G}/sprites/gai/wood_elf/{team}/{name(c, sex)}.png')

for (sex, g), upload in PORTRAITS.items():
    A = key(U + upload + '-image.jpg'); H, W = A.shape[:2]
    for i, c in enumerate(GROUPS[g]):
        x, y = (i % 2) * W // 2, (i // 2) * H // 2
        save(Image.fromarray(A[y + 4:y + H // 2 - 4, x + 4:x + W // 2 - 4]).resize((128, 128), Image.LANCZOS), f'{G}/portraits_gai/wood_elf/{name(c, sex)}.png')
