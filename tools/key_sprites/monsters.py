#!/usr/bin/env python3
"""Monster pose sheets from Google (Gemini) pictures: design/art_prompts_monsters.md in the Project.

A source, src/mon_<id>.jpg, is the same 4x4 grid as the people's (build.py), on green or magenta. One sheet serves both sides.
Out: game/sprites/key/mon/<id>.png in 300 px cells, and it prints KEY_MON for sprites.js.
A boss (BOSSES) has a second source, src/mon_<id>_sp.jpg: two special moves of four steps, front (rows 1, 2) and back (rows 3, 4).
Its two sheets, <id>.png and <id>_sp.png, share one scale and have 400 px cells.
Run: python3 tools/key_sprites/monsters.py
"""
import os
import numpy as np
from PIL import Image
from scipy import ndimage as nd

HERE = os.path.dirname(os.path.abspath(__file__))
SRC, OUT = os.path.join(HERE, 'src'), os.path.join(HERE, '..', '..', 'game', 'sprites', 'key', 'mon')
CELL, AX, GROUND = 300, 150, 282
# kind: four legs, long (four legs, stood higher in the cell so it can be drawn larger), many legs, wing (hovers), root (plants, held by their base), worm, two legs, float (robes and mist, a little off the ground), blob (slimes and maws, centred on their base), chest (mimics, which hop). high: the standing figure in tile radii (a person is 2.3)
LOOKS = {'dire_wolf': ('four', 1.65), 'snow_wolf': ('four', 1.75), 'shadow_wolf': ('four', 1.65), 'spirit_warder': ('four', 1.75),
         'cave_bear': ('four', 2.1), 'frost_bear': ('four', 2.2), 'ironhide_bear': ('four', 2.1),
         'giant_spider': ('many', 1.6), 'frost_spider': ('many', 1.6), 'venom_spider': ('many', 1.65),
         'giant_bat': ('wing', 1.4), 'vampire_bat': ('wing', 1.3), 'echo_bat': ('wing', 1.4),
         'scorpion': ('many', 1.8), 'vine_scorpion': ('many', 1.8), 'sun_scorpion': ('many', 1.8),
         'marsh_crab': ('many', 1.35), 'crystal_crab': ('many', 1.7), 'pearl_crab': ('many', 1.35),
         'man_eater': ('root', 2.2), 'nightshade': ('root', 2.2), 'blood_lily': ('root', 2.3),
         'cave_worm': ('worm', 1.9), 'grave_worm': ('worm', 2.0), 'ironjaw_worm': ('worm', 2.0),
         'minotaur': ('two', 2.8), 'storm_minotaur': ('two', 2.8), 'lava_minotaur': ('two', 2.8), 'barrow_king': ('two', 2.65),
         'ghoul': ('two', 2.05), 'plague_ghoul': ('two', 2.1), 'fallen_zealot': ('two', 2.3), 'skeleton': ('two', 2.2),
         'bone_archer': ('two', 2.25), 'venom_archer': ('two', 2.25), 'spellbone_archer': ('two', 2.25), 'skeleton_archer': ('two', 2.2),
         'banshee': ('float', 2.3), 'mad_wisp': ('float', 2.3), 'mourning_dryad': ('float', 2.3), 'dread_wraith': ('float', 2.4),
         'bone_golem': ('two', 2.75), 'moss_golem': ('two', 2.65), 'ice_golem': ('two', 2.65), 'stone_golem': ('two', 2.65), 'frost_colossus': ('two', 3.2),
         'fire_elemental': ('two', 2.5), 'water_elemental': ('two', 2.4), 'storm_elemental': ('two', 2.5),
         'drake_whelp': ('long', 1.85), 'venom_whelp': ('long', 1.85), 'shadow_whelp': ('long', 1.85),
         'elder_drake': ('long', 2.9), 'void_drake': ('long', 2.9), 'radiant_drake': ('long', 2.9),
         'basilisk': ('long', 1.75), 'mire_basilisk': ('long', 1.55), 'jade_basilisk': ('long', 2.1),
         'maw_horror': ('blob', 2.15), 'void_maw': ('blob', 2.1), 'fungal_maw': ('blob', 2.2),
         'bog_ooze': ('blob', 1.8), 'acid_ooze': ('blob', 1.7), 'moss_jelly': ('blob', 1.8),
         'crowned_slime': ('blob', 2.8), 'radiant_crowned_slime': ('blob', 2.8), 'ember_crowned_slime': ('blob', 2.8),
         'imp': ('wing', 1.75), 'storm_imp': ('wing', 1.75), 'venom_imp': ('wing', 1.7),
         'watching_eye': ('wing', 1.6), 'storm_eye': ('wing', 1.55), 'radiant_eye': ('wing', 1.35),
         'mimic': ('chest', 1.65), 'iron_mimic': ('chest', 1.6), 'gilded_mimic': ('chest', 1.65)}
# the Heralds' and the Vigil's demons and angels (design/art_prompts_heralds_vigil.md in the Project)
BOSSES = {'karnagh': ('two', 3.2), 'sel_vaurith': ('two', 3.2), 'oth_merrow': ('two', 3.1), 'morgrath': ('two', 3.2), 'dravenna': ('float', 3.3), 'ysmerel': ('two', 3.2), 'iriel': ('float', 3.3), 'uhl': ('float', 3.5), 'vorumak': ('two', 3.2)}
LOOKS.update(BOSSES)
SHADE = {'maw_horror': 14, 'void_maw': 14, 'fungal_maw': 14, 'uhl': 105, 'uhl_sp': 105}     # sheets with a shadow on the ground: how green a pixel may be before it is background
WOLVES = ('dire_wolf', 'snow_wolf', 'shadow_wolf', 'spirit_warder')
HOVER = .55      # how high a flier hangs, in tile radii
LOW = {'imp': .1, 'storm_imp': .1, 'venom_imp': .1, 'watching_eye': .15, 'storm_eye': .2, 'radiant_eye': .25}     # the bigger ones hang lower, or they seem to be in the hex behind


def key(im, most=None):
    a = im.astype(np.int16)
    R, G, B = a[..., 0], a[..., 1], a[..., 2]
    green = im[2, 2, 1] > 200
    k = (G - np.maximum(R, B)) if green else (np.minimum(R, B) - G)
    on = k < (most or (45 if green else 70))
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


def biggest(p):
    """the figure without loose specks"""
    lab, _ = nd.label(p[..., 3] > 0, np.ones((3, 3)))
    size = np.bincount(lab.ravel())
    size[0] = 0
    p[..., 3][lab != size.argmax()] = 0


def bloom(c, s):
    """Ysmerel: her two sheets came with different flowers. The one on the specials, nearer her portrait, goes on both."""
    def flower(p, x, y):
        ys, xs = np.mgrid[:p.shape[0], :p.shape[1]]
        v = p[..., :3].astype(int)
        m = (np.hypot(xs - x, ys - y) < 64) & (v.min(-1) > 95) & (p[..., 3] > 0)
        return nd.binary_dilation(nd.binary_fill_holes(nd.binary_closing(m, iterations=5)), iterations=2) & (p[..., 3] > 0)
    face, new = s[0][0], flower(s[0][0], 175, 176)
    for (r, q), (x, y) in {(0, 1): (173, 184), (0, 2): (175, 182), (1, 0): (180, 208), (1, 1): (166, 208), (1, 2): (300, 158)}.items():
        p, old, by = c[r][q], flower(c[r][q], x, y), (y - 176, x - 175)
        f, on = np.roll(face, by, (0, 1)), np.roll(new, by, (0, 1))
        xs, hit = np.arange(p.shape[1]), (r, q) == (1, 2)
        if hit:                                                          # the horn starts there
            old &= xs < x + 38
        dark = old & ~on & (xs > x + (-14 if hit else 20))               # where the old petals lay over the neck
        p[..., 3][old & ~on & ~dark] = 0
        p[dark, :3] = 26, 28, 36
        p[on] = f[on]
    c[0][0], c[0][3] = s[0][0].copy(), s[0][3].copy()


def veins(c):
    """her veins are teal, and the background's pink is taken out of her violet"""
    for p in (p for row in c for p in row):
        x = p[..., :3].astype(float)
        m = (p[..., 3] > 0) & (x[..., 1] - x[..., 0] > 7) & (x[..., 2] - x[..., 0] > 4) & (x[..., 1] > 60)
        p[m, 0] = x[m, 0] * .5
        ex = np.maximum(np.minimum(x[..., 0], x[..., 2]) - x[..., 1] - 16, 0)
        p[..., 0], p[..., 2] = np.where(ex > 0, x[..., 0] - ex, p[..., 0]), x[..., 2] - ex


def match(s, t):
    """gives pose s the colours of pose t"""
    m, n = s[..., 3] > 0, t[..., 3] > 0
    for q in range(3):
        o = np.argsort(np.argsort(s[..., q][m], kind='stable'), kind='stable')
        r = np.sort(t[..., q][n])
        s[..., q][m] = r[(o * len(r) // len(o)).clip(0, len(r) - 1)]


def warm(c):
    """the background's pink on Iriel's cream edges"""
    for p in (p for row in c for p in row):
        p[..., 2] = np.minimum(p[..., 2], p[..., 1] * .92)
        p[..., 0] = np.minimum(p[..., 0], p[..., 1] * 2.4 + 10)


def mend(k, c):
    if k == 'iriel':                    # the front strike and the back hit went the wrong way
        for r, q in ((1, 1), (3, 2)):
            c[r][q] = c[r][q][:, ::-1].copy()
        warm(c)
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


    if k == 'dread_wraith':             # wind-up and strike looked the wrong way
        for q in (0, 1):
            c[1][q] = c[1][q][:, ::-1].copy()
    if k in ('dread_wraith', 'mad_wisp'):   # hit from behind it showed an empty hood: it leans back instead
        c[3][2] = lean(c[2][0], 11)
    if k == 'storm_minotaur':           # breath in the background's colour
        for p in (p for row in c for p in row):
            x = p[..., :3].astype(int)
            p[..., 3][np.minimum(x[..., 0], x[..., 2]) - x[..., 1] > 28] = 0
    if k == 'mourning_dryad':           # green eyes in four poses, amber in the rest
        for p in c[0]:
            x = p[..., :3].astype(int)
            y0 = box(p)[1]
            m = (x[..., 1] - np.maximum(x[..., 0], x[..., 2]) > 4) & (x[..., 1] > 55) & (p[..., 3] > 0)
            m[:y0 + 55], m[y0 + 100:] = False, False
            xs = np.where(p[y0 + 55:y0 + 100, :, 3].any(0))[0]
            m[:, xs.min() + 85:] = False         # leaves behind the ear
            g = x[..., 1][m]
            p[m, 0], p[m, 1], p[m, 2] = (g * 1.15).clip(0, 255), g * .72, g * .2
    if k == 'void_drake':               # the wings went from violet to rust and back; the wind-up looked behind it
        c[1][0], c[2][0] = c[0][0].copy(), c[2][3].copy()
        for p in (p for row in c for p in row):
            x = p[..., :3].astype(float)
            m = (p[..., 3] > 0) & (x[..., 0] - x[..., 2] > 6)
            p[m, 0], p[m, 2] = x[m, 0] * .84, x[m, 0] * 1.02
    if k in ('drake_whelp', 'venom_whelp', 'shadow_whelp'):     # fell the way it had not been looking
        c[3][3] = c[3][3][:, ::-1].copy()
    if k == 'drake_whelp':              # one puff of smoke took the background's green
        p = c[1][1]
        lab, _ = nd.label(p[..., 3] > 0)
        size = np.bincount(lab.ravel())
        size[0] = 0
        p[..., 3][lab != size.argmax()] = 0
    if k == 'mire_basilisk':            # the tail was cut off by the edge of its square: a point on it
        a = c[1][1][..., 3]
        x1 = box(c[1][1])[2]
        ys = np.where(a[:, x1 - 1] > 0)[0]
        n = 70
        for i in range(n):
            col = np.where(a[:, x1 - n + i] > 0)[0]
            col = col[col < ys.max() + 60]
            mid, half = (col.min() + col.max()) / 2, (col.max() - col.min()) / 2 * (1 - (i / n) ** 2)
            a[:ys.max() + 60, x1 - n + i][np.abs(np.arange(ys.max() + 60) - mid) > half] = 0
            for y in (int(mid - half), int(mid + half)):
                c[1][1][y - 1:y + 2, x1 - n + i, :3] = 38, 32, 24


    if k == 'bog_ooze':                 # the skull in its back showed its face in two walking poses only
        n = c[2][0].shape[0]
        ys, xs = np.mgrid[:n, :n]
        for q, x, y in ((1, 370, 206), (3, 366, 214)):
            dx, dy = x - 321, y - 177
            t = (1 - np.hypot((xs - x) / 56, (ys - y - 9) / 72)).clip(0, .14)[..., None] / .14
            src = np.roll(c[2][0], (dy, dx), (0, 1))
            t = t * (src[..., 3:] > 0) * (c[2][q][..., 3:] > 0)
            c[2][q][..., :3] = (src[..., :3] * t + c[2][q][..., :3] * (1 - t)).astype(np.uint8)
    if k == 'radiant_crowned_slime':    # its crown lost the sun's rays in two back poses
        p = Image.fromarray(c[2][2]).convert('RGBa')
        n, b = p.width, box(c[2][2])[3]
        a = np.array(p.transform((n, n), Image.AFFINE, (.94, 0, n * .03, 0, 1.16, -b * .16), Image.BICUBIC).convert('RGBA'))
        a[..., 3] = np.where(a[..., 3] >= 128, 255, 0)
        c[2][0], c[3][3] = a, c[1][3].copy()


def lean(p, deg):
    im = Image.fromarray(p).convert('RGBa').rotate(deg, Image.BICUBIC, center=(p.shape[1] / 2, box(p)[3])).convert('RGBA')
    a = np.array(im)
    a[..., 3] = np.where(a[..., 3] >= 128, 255, 0)
    return a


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
    a = key(np.array(Image.open(os.path.join(SRC, f'mon_{name}.jpg')).convert('RGB')), SHADE.get(name))
    n = a.shape[0] // 4
    return [[a[r * n:r * n + n, q * n:q * n + n].copy() for q in range(4)] for r in range(4)]


def box(p):
    ys, xs = np.where(p[..., 3] > 0)
    return xs.min(), ys.min(), xs.max() + 1, ys.max() + 1


def middle(p, kind):
    on = p[..., 3] > 0
    if kind in ('root', 'blob'):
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
    high_up = kind in ('long', 'blob', 'chest')
    ground = 264 if high_up else GROUND
    unit = tall / high                                   # source px in a tile radius
    dip = tall * (.12 if kind in ('blob', 'chest') else .09 if kind in ('four', 'many', 'long') else .05 if kind not in ('wing', 'float') else 0)     # the near feet stand below the hex centre
    place, reach = {}, 1.
    boss = cells(k + '_sp') if k in BOSSES and os.path.exists(os.path.join(SRC, f'mon_{k}_sp.jpg')) else []     # the specials may come later
    if k == 'iriel':
        boss[1][1] = boss[1][1][:, ::-1].copy()          # it went the wrong way
        p = boss[3][2]                                   # from behind, the embrace had a third arm, low on the left
        x = p[..., :3].astype(int)
        m = (x[..., 0] - x[..., 2] > 105) & (x[..., 0] - x[..., 1] > 45) & (p[..., 3] > 0)
        m[:, 150:] = m[:180] = m[320:] = False
        m = nd.binary_dilation(nd.binary_closing(m, iterations=3), iterations=4)
        p[..., 3][m] = 0
        biggest(p)
        warm(boss)
    if k == 'uhl':
        for r, q in ((r, q) for r in range(4) for q in range(4)):      # a feather from the next square; the specials came with redder antlers
            p = boss[r][q]
            lab, _ = nd.label(nd.binary_dilation(p[..., 3] > 0, iterations=4))
            p[..., 3][lab != np.bincount(lab[p[..., 3] > 0]).argmax()] = 0
            match(p, c[r // 2 * 2][0])
        for p in (p for row in c + boss for p in row):                 # the background's pink, in his antlers and between the feathers
            x = p[..., :3].astype(float)
            ex = np.maximum(np.minimum(x[..., 0], x[..., 2]) - x[..., 1] - 6, 0)
            p[..., 0], p[..., 2] = x[..., 0] - ex * .6, x[..., 2] - ex
    if k == 'vorumak':                                   # from behind, the second special's first step lost an arm and a side: he stands instead
        boss[3][0] = boss[2][0].copy()
    if k == 'ysmerel':
        for p in (p for row in boss for p in row):       # a ribbon's end from the next square, streaks
            biggest(p)
        veins(c), veins(boss), bloom(c, boss)
    for r, q in ((r, q) for r in range(4) for q in range(4) if boss):     # a special keeps the ground of the first sheet's standing pose; its feet stay on their spot
        p, st = boss[r][q], c[r // 2 * 2][0]
        b, mx = box(p), middle(st, kind)
        gy = box(st)[3] - dip + (.12 * unit if kind == 'float' else 0)
        place[r + 4, q] = mx, gy
        reach = max(reach, (mx - b[0]) / (AX - 3), (b[2] - mx) / (AX - 3), (gy - b[1]) / (ground - 16), (b[3] - gy) / (297 - ground))
    for r in range(4):
        for q in range(4):
            p = c[r][q]
            b, st = box(p), box(c[r // 2 * 2][0])
            mx, gy = middle(p, kind if (r % 2, q) != (1, 3) else 'fall'), b[3] - dip
            if kind == 'wing' and (r % 2, q) != (1, 3):  # keeps its height from pose to pose, as drawn
                gy = st[3] + LOW.get(k, HOVER) * unit
            elif kind == 'float' and (r % 2, q) != (1, 3):
                gy = st[3] + .12 * unit
            elif kind == 'chest' and (r % 2, q) == (0, 2):   # a hop
                gy = st[3] - dip
            elif (r % 2, q) == (1, 1):                   # a leap: the ground is where the wind-up stood
                gy = max(b[3], box(c[r][0])[3] - (0 if kind in ('four', 'long') else 999)) - dip
            place[r, q] = mx, gy
            reach = max(reach, (mx - b[0]) / (AX - 3), (b[2] - mx) / (AX - 3), (gy - b[1]) / (ground - 16), (b[3] - gy) / (297 - ground))
    z = 1 / reach
    if k in BOSSES:
        return bosses(k, c + boss, place, reach, ground, unit)
    sheet = Image.new('RGBA', (CELL * 4, CELL * 4))
    for (r, q), (mx, gy) in place.items():
        p = c[r][q]
        ay = ground - 1
        im = Image.fromarray(p).convert('RGBa').transform((CELL, CELL), Image.AFFINE, (reach, 0, mx - AX * reach, 0, reach, gy - (ay - 0) * reach), Image.BICUBIC) if reach < 1.2 else \
            shrink(p, mx, gy, reach, ay)
        sheet.paste(im.convert('RGBA'), (q * CELL, r * CELL))
    os.makedirs(OUT, exist_ok=True)
    save(sheet, os.path.join(OUT, k + '.png'))
    top = max(place[r, 0][1] - box(c[r][0])[1] for r in (0, 2)) * z / CELL   # the higher head, front or back, above the hex centre
    size = CELL * reach / unit                           # the cell in tile radii
    return f"{k}: {{ k: {size / 1.7:.3f}, tall: {top:.3f}{', fly: true' if kind == 'wing' else ''}{', at: .88' if high_up else ''}{hands(k, sheet)} }}"


def bosses(k, c, place, reach, ground, unit, n=400):
    f = CELL * reach / n
    for half, name in ((0, k), (4, k + '_sp')):
        if half and len(c) < 8:
            continue
        sheet = Image.new('RGBA', (n * 4, n * 4))
        for r in range(4):
            for q in range(4):
                mx, gy = place[r + half, q]
                big = Image.fromarray(c[r + half][q]).convert('RGBa').transform((n * 4, n * 4), Image.AFFINE, (f / 4, 0, mx - AX * reach, 0, f / 4, gy - (ground - 1) * reach), Image.BILINEAR)
                sheet.paste(big.resize((n, n), Image.BOX).convert('RGBA'), (q * n, r * n))
        save(sheet, os.path.join(OUT, name + '.png'))
    top = max(place[r, 0][1] - box(c[r][0])[1] for r in (0, 2)) / reach / CELL
    return f"{k}: {{ k: {CELL * reach / unit / 1.7:.3f}, tall: {top:.3f}, boss: {'true' if len(c) > 4 else 1} }}"


# what it swings, and how large beside a person's; the strike poses keep an empty fist
ARMS = {'minotaur': ('axe', 1.5), 'storm_minotaur': ('axe', 1.5), 'lava_minotaur': ('axe', 1.5), 'barrow_king': ('greatsword', 1.1),
        'bone_archer': ('bow', .95), 'venom_archer': ('bow', .95), 'spellbone_archer': ('bow', .95), 'skeleton_archer': ('bow', .95)}


def hands(k, sheet):
    if k not in ARMS:
        return ''
    a = np.array(sheet)[..., 3] > 127
    out = []
    for pose, turn in ((4, -42), (5, 176), (12, -138), (13, -16)):
        on = a[pose // 4 * CELL:][:CELL, pose % 4 * CELL:][:, :CELL]
        ys, xs = np.where(on)
        n = .035 * CELL                                  # half a fist
        if pose in (5, 13):                              # the far end of the straight arm
            tip = xs.min() if pose == 5 else xs.max()
            near = np.abs(xs - tip) < n * 1.5
            x, y = tip + (n if pose == 5 else -n), np.median(ys[near])
        else:                                            # the raised fist: the top of the outer side
            w = xs.max() - xs.min()
            side = xs < xs.min() + w * .33 if pose == 4 else xs > xs.max() - w * .33
            top = ys[side].min()
            near = side & (ys < top + n * 1.5)
            x, y = np.median(xs[near]), top + n
        out.append(f'{pose}: [{x / CELL:.3f}, {y / CELL:.3f}, {turn}]')
    return f", arm: '{ARMS[k][0]}', big: {ARMS[k][1]}, grip: {{ {', '.join(out)} }}"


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
    import sys
    if sys.argv[1:]:
        LOOKS = {k: LOOKS[k] for k in sys.argv[1:]}
    print('const KEY_MON = { ' + ',\n    '.join(build(k, *v) for k, v in LOOKS.items()) + ' };')
