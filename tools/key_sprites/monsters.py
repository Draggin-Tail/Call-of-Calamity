#!/usr/bin/env python3
"""Monster pose sheets from Google (Gemini) pictures: design/art_prompts_monsters.md in the Project.

A source, src/mon_<id>.jpg, is the same 4x4 grid as the people's (build.py), on green or magenta. One sheet serves both sides.
Out: game/sprites/key/mon/<id>.png in 300 px cells, and it prints KEY_MON for sprites.js.
Run: python3 tools/key_sprites/monsters.py
"""
import os
import numpy as np
from PIL import Image
from scipy import ndimage as nd

HERE = os.path.dirname(os.path.abspath(__file__))
SRC, OUT = os.path.join(HERE, 'src'), os.path.join(HERE, '..', '..', 'game', 'sprites', 'key', 'mon')
CELL, AX, GROUND = 300, 150, 282
# kind: four legs, many legs, wing (hovers), root (plants, held by their base), worm. high: the standing figure in tile radii (a person is 2.3)
LOOKS = {'dire_wolf': ('four', 1.65), 'snow_wolf': ('four', 1.75), 'shadow_wolf': ('four', 1.65), 'spirit_warder': ('four', 1.75),
         'cave_bear': ('four', 2.1), 'frost_bear': ('four', 2.2), 'ironhide_bear': ('four', 2.1),
         'giant_spider': ('many', 1.6), 'frost_spider': ('many', 1.6), 'venom_spider': ('many', 1.65),
         'giant_bat': ('wing', 1.4), 'vampire_bat': ('wing', 1.3), 'echo_bat': ('wing', 1.4),
         'scorpion': ('many', 1.8), 'vine_scorpion': ('many', 1.8), 'sun_scorpion': ('many', 1.8),
         'marsh_crab': ('many', 1.35), 'crystal_crab': ('many', 1.7), 'pearl_crab': ('many', 1.35),
         'man_eater': ('root', 2.2), 'nightshade': ('root', 2.2), 'blood_lily': ('root', 2.3),
         'cave_worm': ('worm', 1.9), 'grave_worm': ('worm', 2.0), 'ironjaw_worm': ('worm', 2.0)}
WOLVES = ('dire_wolf', 'snow_wolf', 'shadow_wolf', 'spirit_warder')
HOVER = .55      # how high a flier hangs, in tile radii


def key(im):
    a = im.astype(np.int16)
    R, G, B = a[..., 0], a[..., 1], a[..., 2]
    green = im[2, 2, 1] > 200
    k = (G - np.maximum(R, B)) if green else (np.minimum(R, B) - G)
    on = k < (45 if green else 70)
    lab, _ = nd.label(~on)
    hole = (np.bincount(lab.ravel())[lab] < 260) & ~on if green else np.zeros_like(on)      # a hole the size of an eye is paint
    rim = nd.binary_dilation(~on, iterations=4)
    out = a.copy()
    if green:
        out[..., 1] = np.where(rim | hole, np.minimum(G, np.maximum(R, B) + 6), G)
    else:
        ex = np.where(rim, np.maximum(np.minimum(R, B) - G - 4, 0), 0)
        out[..., 0], out[..., 2] = R - ex, B - ex
    on |= hole
    lab, _ = nd.label(on)
    on &= np.bincount(lab.ravel())[lab] > 40
    return np.dstack([out.clip(0, 255).astype(np.uint8), (on * 255).astype(np.uint8)])


def match(s, t):
    """gives pose s the colours of pose t"""
    m, n = s[..., 3] > 0, t[..., 3] > 0
    for q in range(3):
        o = np.argsort(np.argsort(s[..., q][m], kind='stable'), kind='stable')
        r = np.sort(t[..., q][n])
        s[..., q][m] = r[(o * len(r) // len(o)).clip(0, len(r) - 1)]


def mend(k, c):
    if k in WOLVES:                     # hit, they stood up like people: they crouch
        c[1][2], c[3][2] = c[1][0].copy(), c[3][0].copy()
    if k == 'frost_spider':             # three back poses came out dark
        for r, q in ((2, 0), (2, 1), (3, 0)):
            match(c[r][q], c[2][2])
    if k == 'giant_bat':                # a green eye
        x = c[1][1]
        x[..., 1] = np.minimum(x[..., 1], np.maximum(x[..., 0], x[..., 2]))
    if k == 'nightshade':               # a vine and a flower came and went
        c[0][2], c[2][2] = c[0][1].copy(), c[2][1].copy()


    if k == 'cave_worm':                # two sheets make one: the first turned violet in seven poses, the second is cut off or has legs in four
        d = cells(k + '_2')
        for r, q in ((1, 2), (3, 2)):   # the hit comes from the second, which is drawn a little larger
            c[r][q] = smaller(d[r][q], .92)
        for r, q, o in ((0, 3, (0, 1)), (2, 2, (2, 0)), (2, 3, (2, 1))):
            c[r][q] = c[o[0]][o[1]].copy()
        match(c[1][3], c[1][1])
        match(c[3][3], c[3][1])
        for r in (1, 3):                # loose specks beside the fallen body
            lab, _ = nd.label(c[r][3][..., 3] > 0, np.ones((3, 3)))
            size = np.bincount(lab.ravel())
            size[0] = 0
            c[r][3][..., 3][lab != size.argmax()] = 0


def smaller(p, f):
    n = p.shape[0]
    m = round(n * f)
    im = Image.fromarray(p).convert('RGBa').resize((m, m), Image.LANCZOS).convert('RGBA')
    out = Image.new('RGBA', (n, n))
    out.paste(im, ((n - m) // 2, n - m))
    a = np.array(out)
    a[..., 3] = np.where(a[..., 3] >= 128, 255, 0)
    return a


def cells(name):
    a = key(np.array(Image.open(os.path.join(SRC, f'mon_{name}.jpg')).convert('RGB')))
    n = a.shape[0] // 4
    return [[a[r * n:r * n + n, q * n:q * n + n].copy() for q in range(4)] for r in range(4)]


def box(p):
    ys, xs = np.where(p[..., 3] > 0)
    return xs.min(), ys.min(), xs.max() + 1, ys.max() + 1


def middle(p, kind):
    on = p[..., 3] > 0
    if kind == 'root':
        b = box(p)[3]
        on = on.copy()
        on[:int(b - (b - box(p)[1]) * .14)] = False
        xs = np.where(on.any(0))[0]
        return (xs.min() + xs.max() + 1) / 2
    return on.sum(0) @ np.arange(on.shape[1]) / on.sum()


def build(k, kind, high):
    c = cells(k)
    mend(k, c)
    x0, y0, x1, y1 = box(c[0][0])
    tall = y1 - y0
    unit = tall / high                                   # source px in a tile radius
    dip = tall * (.09 if kind in ('four', 'many') else .05 if kind != 'wing' else 0)     # the near feet stand below the hex centre
    place, reach = {}, 1.
    for r in range(4):
        for q in range(4):
            p = c[r][q]
            b, st = box(p), box(c[r // 2 * 2][0])
            mx, gy = middle(p, kind if (r % 2, q) != (1, 3) else 'fall'), b[3] - dip
            if kind == 'wing' and (r % 2, q) != (1, 3):  # keeps its height from pose to pose, as drawn
                gy = st[3] + HOVER * unit
            elif (r % 2, q) == (1, 1):                   # a leap: the ground is where the wind-up stood
                gy = max(b[3], box(c[r][0])[3] - (0 if kind == 'four' else 999)) - dip
            place[r, q] = mx, gy
            reach = max(reach, (mx - b[0]) / (AX - 3), (b[2] - mx) / (AX - 3), (gy - b[1]) / (GROUND - 16), (b[3] - gy) / 15)
    z = 1 / reach
    sheet = Image.new('RGBA', (CELL * 4, CELL * 4))
    for (r, q), (mx, gy) in place.items():
        p = c[r][q]
        ay = GROUND - 1
        im = Image.fromarray(p).convert('RGBa').transform((CELL, CELL), Image.AFFINE, (reach, 0, mx - AX * reach, 0, reach, gy - (ay - 0) * reach), Image.BICUBIC) if reach < 1.2 else \
            shrink(p, mx, gy, reach, ay)
        sheet.paste(im.convert('RGBA'), (q * CELL, r * CELL))
    os.makedirs(OUT, exist_ok=True)
    save(sheet, os.path.join(OUT, k + '.png'))
    top = max(place[r, 0][1] - box(c[r][0])[1] for r in (0, 2)) * z / CELL   # the higher head, front or back, above the hex centre
    size = CELL * reach / unit                           # the cell in tile radii
    return f"{k}: {{ k: {size / 1.7:.3f}, tall: {top:.3f}{', fly: true' if kind == 'wing' else ''} }}"


def shrink(p, mx, gy, reach, ay):
    n = CELL * 4                                         # drawn large first, then averaged down, so thin legs stay whole
    f = reach / 4
    big = Image.fromarray(p).convert('RGBa').transform((n, n), Image.AFFINE, (f, 0, mx - AX * reach, 0, f, gy - ay * reach), Image.BILINEAR)
    return big.resize((CELL, CELL), Image.BOX)


def save(im, path):
    a = np.array(im)
    a[..., 3][a[..., 3] < 24] = 0
    Image.fromarray(a).quantize(256, method=Image.FASTOCTREE, dither=0).save(path, optimize=True)


if __name__ == '__main__':
    print('const KEY_MON = { ' + ',\n    '.join(build(k, *v) for k, v in LOOKS.items()) + ' };')
