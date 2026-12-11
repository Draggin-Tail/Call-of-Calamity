# Weapons keep their own colour for both teams (user, 2026-12-10). The team tint in cut.py also caught blades, axe heads and a few
# crossbows and hafts on the human sheets; this takes it off again, working on the finished sheets (the uploads are not kept).
# Per class: strokes over the front and the back figure, in 64px frame coordinates of the first idle frame. Only team-tinted pixels
# under a stroke change (where ally and enemy differ), so cloth under a generous stroke is the one thing to watch. Each stroke is
# carried into all 80 frames by running it through the same pose() as the figure. Magic (runes, lightning, glowing blades) and
# shields keep the team colour. Run once on freshly cut sheets, from the repo root: python3 tools/gai/steel.py game
import sys, os
import numpy as np
from PIL import Image, ImageDraw
here = os.path.dirname(os.path.abspath(__file__))
exec(open(os.path.join(here, 'cut.py')).read().split("T1=['squire'")[0].replace("OUT=sys.argv[1]", "OUT=None").split("def sheet(")[0])
src = open(os.path.join(here, 'cut.py')).read(); exec("ANIMS=[" + src.split("ANIMS=[")[1].split("def sheet(")[0])
D = sys.argv[1] + '/sprites/gai'
# a stroke: (width, points) for a line, ('poly', points) for an area. 'steel' or 'wood'.
L = lambda w, *p: (w, list(p)); A = lambda *p: ('poly', list(p)); O = lambda x, y, r: ('o', [(x, y), r])
S, W = 'steel', 'wood'
WEAPONS = {
 'squire': ([(S, L(5, (9, 50), (25, 40))), (S, L(3, (23, 38), (27, 44)))], [(S, L(5, (39, 42), (54, 34)))]),
 'acolyte': ([(S, O(15, 47, 6)), (S, L(3, (18, 45), (27, 39)))], [(S, O(48, 34, 6)), (S, L(3, (46, 36), (39, 42)))]),
 'warrior': ([(S, L(6, (21, 45), (46, 58))), (S, L(3, (24, 40), (19, 50))), (S, O(13, 39, 2))], [(S, O(50, 38, 2.5)), (S, L(3, (49, 39), (44, 42)))]),
 'sentinel': ([(S, O(13, 51, 6))], [(S, O(48, 44, 2.5))]),
 'rogue': ([(S, L(4, (12, 48), (22, 40))), (S, L(4, (36, 51), (45, 42)))], [(S, L(4, (19, 44), (26, 51))), (S, L(4.5, (41, 41), (49, 46)))]),
 'berserker': ([(S, A((10, 40), (17, 42), (19, 47), (25, 49), (20, 57), (10, 57)))], [(S, A((47, 40), (54, 43), (54, 57), (43, 57), (38, 49), (45, 47)))]),
 'marksman': ([(S, A((11, 42), (19, 42), (17, 50), (28, 49), (27, 56), (11, 56)))], [(S, A((43, 40), (52, 40), (49, 46), (43, 47)))]),
 'tracker': ([(S, A((50, 4), (52, 9), (49, 22), (45, 21), (46, 12)))], [(S, A((12, 6), (16, 8), (19, 20), (15, 22), (12, 14)))]),
 'cleric': ([(S, O(16, 47, 6)), (S, L(3, (19, 45), (26, 38)))], [(S, O(47, 47, 5.5))]),
 'necro': ([(W, L(3.5, (41, 58), (43, 40), (47, 15)))], [(W, L(3.5, (22, 58), (20, 40), (16, 16)))]),
 'enchanter': ([], [(W, L(3, (46.5, 16), (48, 25)))]),
 'bard': ([(S, L(3, (8, 57), (19, 43))), (S, O(19.5, 41.5, 2.8))], [(S, L(3, (43, 41), (53, 52)))]),
 'shadowknight': ([(S, L(7, (7, 57), (27, 40)))], [(S, L(7, (39, 41), (54, 53)))]),
 'warlord': ([(S, A((8, 6), (17, 2), (19, 12), (24, 14), (19, 17), (16, 26), (8, 21)))], [(S, A((46, 3), (50, 8), (54, 9), (54, 23), (48, 22), (42, 14), (46, 11)))]),
 'assassin': ([(S, L(4, (13, 31), (16, 36), (23, 40)))], [(S, L(4, (42, 43), (46, 46), (52, 46)))]),
 'spellbow': ([(W, L(3, (50, 20), (46, 26), (45, 34), (40, 41))), (W, L(3, (13, 49), (19, 46), (26, 48)))], [(W, L(3, (9, 21), (14, 26), (15, 33), (22, 41))), (W, L(3, (47, 38), (54, 32)))]),
 'paladin': ([(S, L(5, (9, 59), (22, 43)))], []),
 'blood_knight': ([(S, L(6, (7, 58), (25, 41)))], [(S, O(50, 38, 2.5))]),
 'warden': ([(S, A((5, 25), (14, 23), (17, 33), (13, 41), (6, 37)))], []),
 'siegebreaker': ([(S, A((8, 40), (20, 39), (18, 43), (22, 46), (30, 47), (29, 51), (16, 52), (14, 56), (9, 51), (14, 46)))], [(S, A((44, 36), (53, 36), (54, 51), (43, 51)))]),
 'zen_archer': ([(S, L(1.8, (13, 29), (22, 33))), (S, L(1.8, (43, 43), (50, 45)))], [(S, L(1.8, (18, 22), (24, 34)))]),
 'ranger': ([(S, L(2.4, (40, 29), (48, 21)))], [(S, L(4, (45, 40), (53, 32))), (S, L(1.8, (12, 24), (19, 35)))]),
 'beastlord': ([(S, L(5, (20, 41), (41, 54))), (S, O(13, 39, 2.5)), (S, O(50, 34, 2.5))], [(S, L(5, (19, 41), (32, 56))), (S, O(13, 35, 2.5)), (S, O(50, 37, 2.5))]),
 'inquisitor': ([(S, O(14, 51, 6.5))], [(S, O(50, 49, 6)), (S, O(13, 26, 6))]),
}
SEXED = {'enchanter': '_m', 'songweaver': '_m', 'druid': '_m'}
K = 8   # strokes are drawn large and shrunk, so a pixel is in when most of it is covered

def stroke_mask(strokes, kind):
    im = Image.new('L', (64 * K, 64 * K), 0); d = ImageDraw.Draw(im)
    for knd, (w, p) in strokes:
        if knd != kind: continue
        if w == 'poly': d.polygon([(x * K, y * K) for x, y in p], fill=255)
        elif w == 'o': (x, y), r = p; d.ellipse([(x - r) * K, (y - r) * K, (x + r) * K, (y + r) * K], fill=255)
        else:
            d.line([(x * K, y * K) for x, y in p], fill=255, width=int(w * K), joint='curve')
            for x, y in (p[0], p[-1]): d.ellipse([(x - w / 2) * K, (y - w / 2) * K, (x + w / 2) * K, (y + w / 2) * K], fill=255)
    return np.asarray(im.resize((64, 64), Image.BOX)) > 90

def put(img, dx=0, dy=0):   # as in cut.py's sheet()
    x = (64 - img.width) // 2 + dx; y = 60 - img.height + dy
    tile = Image.new('RGBA', (64, 64)); tile.alpha_composite(img, (max(0, min(64 - img.width, x)), max(0, y))); return tile

def masks(ref, strokes):
    """The 80 frames' (steel, wood) masks. ref: the finished sheet, whose first idle frames are the front and back figures."""
    figs = []
    for row, st in ((0, strokes[0]), (3, strokes[1])):
        fr = ref.crop((0, row * 64, 64, row * 64 + 64)); x0, y0, x1, y1 = fr.getbbox(); assert y1 == 60, y1
        al = np.asarray(fr)[..., 3]
        m = np.dstack([stroke_mask(st, S) * 255, stroke_mask(st, W) * 255, np.zeros((64, 64)), al]).astype(np.uint8)
        figs.append(Image.fromarray(m).crop((x0, y0, x1, y1)))
    F, B = figs; out = np.zeros((20 * 64, 4 * 64, 2), bool)
    for di, (im, fl) in enumerate([(F, False), (F, False), (F, True), (B, False)]):
        fwd = -1 if im is F else 1
        for k, (kw, dx, dy) in enumerate(ANIMS):
            p = pose(im, fwd, **{a: v for a, v in kw.items() if a not in ('flash', 'dark')}); s = fwd
            if fl: p = p.transpose(Image.FLIP_LEFT_RIGHT); s = -s
            t = np.asarray(put(p, s * dx, dy)).astype(float); on = t[..., 3] > 40
            y, x = ((k // 4) * 4 + di) * 64, (k % 4) * 64
            for c in range(2): out[y:y + 64, x:x + 64, c] = on & (t[..., c] > t[..., 3] * .4)
    return out

def undo(v, kw):   # the value the enemy tint left in red, before this frame's flash and darkening
    if kw.get('flash'): fr, _, _, k = kw['flash']; v = (v - fr * k) / (1 - k)
    return v / (1 - kw.get('dark', 0))

def redo(rgb, kw):
    if kw.get('flash'): *f, k = kw['flash']; rgb = rgb * (1 - k) + np.array(f) * k
    return rgb * (1 - kw.get('dark', 0))

for cls, strokes in WEAPONS.items():
    for name in (cls, cls + SEXED.get(cls, '_f')):
        ims = {t: Image.open(f'{D}/{t}/{name}.png').convert('RGBA') for t in ('ally', 'enemy')}
        px = {t: np.asarray(im).astype(float) for t, im in ims.items()}
        m = masks(ims['ally'], strokes)
        tinted = (np.abs(px['ally'][..., :3] - px['enemy'][..., :3]).sum(-1) > 22) & (px['ally'][..., 3] > 0)
        new = {t: px[t].copy() for t in px}; n = 0
        for row in range(20):
            for col in range(4):
                kw = ANIMS[(row // 4) * 4 + col][0]; box = (slice(row * 64, row * 64 + 64), slice(col * 64, col * 64 + 64))
                for c, ratio in enumerate(((1.04, 1.01, .96), (.9, .66, .46))):
                    sel = m[box][..., c] & tinted[box]
                    if not sel.any(): continue
                    v = np.round(undo(px['enemy'][box][..., 0][sel], kw).clip(0, 255) / 9) * 9
                    rgb = redo(np.outer(v, ratio).clip(0, 255), kw).clip(0, 255)
                    for t in new: q = new[t][box]; q[sel, :3] = rgb
                    n += int(sel.sum())
        for t in new:
            im = Image.fromarray(new[t].round().astype(np.uint8))
            cols = im.getcolors(1 << 16)
            if len(cols) > 256: im = im.quantize(256, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE)
            else:   # lossless: the sheet's own colours plus a few steels
                pal = [c for _, c in cols]; idx = {c: i for i, c in enumerate(pal)}
                a = np.asarray(im).reshape(-1, 4); keys = a.view(np.uint32).ravel(); u, inv = np.unique(keys, return_inverse=True)
                lut = np.array([idx[tuple(np.array([k], np.uint32).view(np.uint8))] for k in u], np.uint8)
                p = Image.fromarray(lut[inv].reshape(im.height, im.width), 'P'); p.putpalette([v for c in pal for v in c], 'RGBA'); im = p
            im.save(f'{D}/{t}/{name}.png', optimize=True)
        print(name, n)
