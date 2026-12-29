"""Cuts the prop sheets made in Google Gemini (src/*.jpg, one prop a row, its versions side by side, on magenta) into strips:
game/props/<name>.png, equal frames, each prop standing on the middle of its frame's bottom edge. How tall each stands on the board is set in PICS (props.js), not here; H below only caps the strip's height in pixels.
python3 tools/props/build.py [sheet ...]: only the sheets named, so that the other strips are not written again"""
import os
import sys
import cv2
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', '..', 'game', 'props')
H = 270
# sheet: (versions a row, [(name, kept, what to centre: 'foot' the trunk or post, 'box' the whole picture)])
SHEETS = {
    'nature': (6, [('oak', 1, 'foot'), ('pine', 1, 'foot'), ('birch', 1, 'foot'), ('dead', 1, 'foot'), ('boulder', 1, 'box'),
                   ('reeds', 1, 'box'), ('stump', 1, 'box'), ('bush', 1, 'box'), ('snowpine', 1, 'foot')]),
    'camp': (4, [('crates', None, 0), ('barrels', 1, 'box'), ('brazier', 1, 'box'), ('tent', 1, 'box'), ('banner', 1, 'foot'),
                 ('signpost', 1, 'foot'), ('lantern', 1, 'foot'), ('hay', 1, 'box'), ('logs', 1, 'box')]),
    'ruins': (4, [('pillar', 1, 'box'), ('column', 1, 'box'), ('grave', 1, 'box'), ('bones', 1, 'box'), ('standing', 1, 'box'),
                  ('obelisk', 1, 'box'), ('cairn', 1, 'box'), ('ice', 1, 'box'), ('crystal', 1, 'box')]),
    'furniture': (4, [('table', 1, 'box'), ('table_rough', 1, 'box'), ('table_round', 1, 'box'), ('table_stone', 1, 'box'),
                      ('armchair', 1, 'box'), ('chair', 1, 'box'), ('stool', 1, 'box'), ('rug', None, 0), ('rug_round', None, 0)]),
    # seen straight on: furniture for the story rooms, and what hangs on or stands against their walls (rooms.js)
    'floor': (4, [('altar', 1, 'box'), ('pew', 1, 'box'), ('lectern', 1, 'box'), ('candles', 1, 'box'), ('throne', 1, 'box'), ('cupboard', 1, 'box')]),
    'walls': (4, [('wall_shelf', 1, 'box'), ('wall_hearth', 1, 'box'), ('wall_night', 1, 'box'), ('wall_glass', 1, 'box'), ('wall_cloth', 1, 'box'), ('wall_door', 1, 'box')]),
    # the two relic boss fights (user, 2026-12-28). 'same': four states of one thing, cut at the same place so that they swap without a jump
    'relics': (4, [('holy_well', 1, 'same'), ('lamp_pillar', 1, 'same'), ('broken_arch', 1, 'box'), ('burned_house', 1, 'box'), ('left_behind', 1, 'box'), ('relic_things', 1, 'box')]),
    # what skills put on the board (user, 2026-12-29; Project doc design/art_prompts_skills.md); drawn by game/placeables.js
    'skill_traps': (4, [('sk_bear_trap', 1, 'same'), ('sk_caltrops', 1, 'box'), ('sk_explosive_trap', 1, 'same'), ('sk_oil_trap', 1, 'same'), ('sk_keg', 1, 'same')]),
    'skill_totems': (4, [('sk_ward', 1, 'same'), ('sk_flame', 1, 'same'), ('sk_tide', 1, 'same'), ('sk_rod', 1, 'same'), ('sk_banner', 1, 'same')]),
    'skill_walls': (4, [('sk_living_wall', 1, 'box'), ('sk_tree', 1, 'same'), ('sk_seedling', 1, 'same'), ('sk_shields', 1, 'box'), ('sk_cart', 1, 'same')]),
    'wagons': (3, [('cart', None, 0), ('wagon', 1, 'box'), ('wagon2', None, 0)]),
}

# Sheets of props that turn with the board (user, 2026-12-24): a row is one prop, its front pointing to the bottom left, straight left and to
# the top left; the right-hand views are these mirrored (props.js, TURN). (name, which of the three were drawn the other way round and are
# mirrored here, how far the ground's middle lies above the lowest point: a share of the body's width for the slanted views and the straight one)
TURN = {
    'turn_pools': [('fountain', '', .25, .25), ('fountain_lion', '', .22, .22), ('crates_a', '', .22, .12), ('crates_b', '', .22, .12)],
    'turn_wells': [('well_tile', '3', .22, .22), ('well_moss', '3', .24, .2), ('well_iron', '', .22, .22), ('well_brick', '3', .22, .16)],
    'turn_carts': [('cart_pies', '', .2, .19), ('cart_fruit', '3', .2, .19), ('cart_soup', '13', .2, .19), ('cart_spice', '3', .2, .19)],
    'turn_wagons': [('handcart', '', .2, .2), ('wagon_cover', '3', .2, .17), ('cart_bread', '13', .2, .19), ('stall_red', '1', .24, .24)],
    'turn_winches': [('winch', '', .22, .14), ('winch_iron', '3', .24, .16), ('arch', '', .2, .3), ('gatehouse', '', .22, .3)],
}
# laid flat on what the game builds, so they turn exactly: the banners' straight view, and the front and back of the gates with their slant undone
FLAT = {'turn_banners': ['sun', 'spears', 'oak', 'stripes'], 'turn_gates': ['studded', 'portcullis', 'chained', 'wrought'], 'turn_gates2': ['hinged', 'lattice', 'royal', 'broken']}


def key(rgb):
    """RGBA floats, premultiplied: magenta and its glow go, the edge keeps the prop's own colour"""
    c = rgb.astype(np.float32)
    pink = np.minimum(c[..., 0], c[..., 2]) - c[..., 1]
    a = np.clip(1 - (pink - 50) / 130, 0, 1)
    a[a < .12] = 0
    p = np.clip(c - (1 - a[..., None]) * np.array([255, 0, 255], np.float32), 0, 255)
    lim = p[..., 1] + 3 * a  # what pink is left in an edge pixel
    over = np.minimum(p[..., 0], p[..., 2]) > lim
    for ch in (0, 2):
        p[..., ch] = np.where(over, np.minimum(p[..., ch], np.maximum(lim, 0)), p[..., ch])
    p = np.minimum(p, a[..., None] * 255)
    return np.dstack([p, a * 255])


def keep_inside(p, rgb):
    """purple glass and flames inside a picture are no background: only pixels near true magenta may be cut"""
    c = rgb.astype(np.int16)
    pure = ((np.minimum(c[..., 0], c[..., 2]) - c[..., 1] > 185) & (abs(c[..., 0] - c[..., 2]) < 40)).astype(np.uint8)
    pure = cv2.morphologyEx(pure, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    safe = cv2.dilate(pure, np.ones((9, 9), np.uint8)) == 0
    p[safe] = np.dstack([rgb.astype(np.float32), np.full(rgb.shape[:2], 255, np.float32)])[safe]
    return p


def glazed(p, rgb):
    """the lamps' panes took on the background's pink: whole again, and warm or grey. The scorched ground under the burned houses goes."""
    q, h = keep_inside(p.copy(), rgb), rgb.shape[0]
    k = h / 2212                                      # rows measured on a picture 2212 high
    pane = np.zeros(rgb.shape[:2], bool)
    for y0, y1, x0, x1 in ((452, 525, 165, 250), (452, 525, 580, 665), (452, 525, 995, 1080), (725, 812, 1478, 1570)):
        pane[int(y0 * k):int(y1 * k), int(x0 * k):int(x1 * k)] = True
    solid = cv2.morphologyEx((p[..., 3] > 200).astype(np.uint8), cv2.MORPH_CLOSE, np.ones((int(61 * k), int(61 * k)), np.uint8)) > 0
    c = rgb.astype(np.int16)
    pane &= solid & ~((np.minimum(c[..., 0], c[..., 2]) - c[..., 1] > 185))
    p[pane] = q[pane]
    lit = pane & (np.arange(rgb.shape[1]) > 400 * k) & (np.arange(rgb.shape[1]) < 1200 * k)
    p[pane, 2] = np.minimum(p[pane, 2], p[pane, 1] * 1.05)
    p[lit, 2] = np.minimum(p[lit, 2], p[lit, 1] * .74)
    p[pane, 0] = np.minimum(p[pane, 0], p[pane, 1] * 1.6 + 8)
    return p


def bands(on, n):
    """n runs of a yes/no line, split at its n-1 widest gaps"""
    idx = np.flatnonzero(on)
    gaps = [(b - a, a, b) for a, b in zip(idx[:-1], idx[1:]) if b - a > 1]
    cut = sorted(sorted(gaps, reverse=True)[:n - 1], key=lambda g: g[1])
    s = [idx[0]] + [g[2] for g in cut]
    e = [g[1] + 1 for g in cut] + [idx[-1] + 1]
    return list(zip(s, e))


def row_bands(m, n):
    """rows: the emptiest line near each expected border"""
    k = np.convolve(m.sum(1), np.ones(3), 'same')
    idx = np.flatnonzero(k > 0)
    runs, s = [], idx[0]
    for a, b in zip(idx[:-1], idx[1:]):
        if b - a > 1:
            runs.append([s, a + 1])
            s = b
    runs.append([s, idx[-1] + 1])
    while len(runs) > n:  # sparks over a fire: join the thinnest run to the one below it
        i = min(range(len(runs) - 1), key=lambda i: runs[i][1] - runs[i][0])
        runs[i + 1][0] = runs[i][0]
        del runs[i]
    assert len(runs) == n, (len(runs), runs)
    return runs


def save(path, p):
    a = p[..., 3:4]
    rgb = np.where(a > 0, p[..., :3] * 255 / np.maximum(a, 1), 0)
    out = np.clip(np.dstack([rgb[..., ::-1], a]), 0, 255).astype(np.uint8)
    out[out[..., 3] < 10] = 0
    Image.fromarray(out[..., [2, 1, 0, 3]]).quantize(256, method=Image.Quantize.FASTOCTREE, dither=0).save(path)  # 256 colours: a third of the size


def snowy(p, rng):
    """snow lying on whatever faces up, for boulders"""
    a, out = p[..., 3], p.copy()
    H, W = a.shape
    top = np.where((a > 128).any(0), (a > 128).argmax(0), H)
    lum = p[..., :3].mean(2)
    lum = cv2.GaussianBlur(lum, (0, 0), 2)
    cap = np.convolve(np.repeat(rng.uniform(.08, .2, W // 6 + 2), 6)[:W], np.ones(5) / 5, 'same') * H
    y = np.arange(H)[:, None]
    lie = (a > 128) & ((y < top[None] + cap[None]) | (lum > 138))
    lie &= y > top[None]
    s = lie[..., None]
    snow = np.dstack([np.full_like(a, v) for v in (226, 238, 248)]) * (.82 + .18 * np.clip(lum / 160, 0, 1))[..., None]
    out[..., :3] = np.where(s, snow, out[..., :3])
    return out


def flats(p, m, rows):
    """carpets and table tops laid flat: the painted slant undone, so the game can lay them along its own rows. Into game/tex/."""
    tex = os.path.join(HERE, '..', '..', 'game', 'tex')
    for (name, _, _), (y0, y1) in zip(rows, row_bands(m, len(rows))):
        if name not in ('table', 'table_rough', 'rug', 'rug_round'):
            continue
        for i, (x0, x1) in enumerate(bands(m[y0:y1].any(0), 4)):
            if name == 'table' and i == 3 or name == 'table_rough' and i:
                continue  # the same boards again
            ys, xs = np.nonzero(m[y0:y1, x0:x1])
            ys, xs = ys + y0, xs + x0
            if name == 'rug_round':
                src, (w, h) = np.float32([[xs.min(), ys.min()], [xs.max(), ys.min()], [xs.min(), ys.max()]]), (256, 256)
            else:
                pt = lambda on: np.float32([xs[on].mean(), ys[on].mean()])
                left, top, right = pt(xs <= xs.min() + 3), pt(ys <= ys.min() + 3), pt(xs >= xs.max() - 3)
                src, (w, h) = np.float32([left, top, left + right - top]), (288, 192) if name == 'rug' else (288, 128)
            q = cv2.warpAffine(p, cv2.getAffineTransform(src, np.float32([[0, 0], [w, 0], [0, h]])), (w, h), flags=cv2.INTER_AREA)
            save(os.path.join(tex, 'flat_%s_%d.png' % (name, i)), q)


def three(p, m, n=4):
    """the rows of a turning sheet, each as its three pictures"""
    for y0, y1 in row_bands(m, n):
        yield [p[y0 + (r := np.flatnonzero(m[y0:y1, x0:x1].any(1)))[0]:y0 + r[-1] + 1, x0:x1] for x0, x1 in bands(m[y0:y1].any(0), 3)]

# Google draws slanted things in ordinary isometric (a long side runs 27 degrees down the screen); a slanted row of hexes runs 46 under the
# battle camera, and it would not draw that when asked (user, 2026-12-25). These are boxes, so steep() turns them: the picture is folded at the
# corner nearest the viewer, its long side, its end and its top each taken to the new angle, which is exact for a box and close for the rest.
# Measured on the cut cells: x of that corner, y there of the top of the walls (eaves) and of the ground; `root`: where the handles leave the
# front; `rise`, `at`: how far the roof's ridge stands above the eaves and how far in; `L`, `W`: length and width along the slants.
STEEP = {
    'handcart': [dict(x=287, top=183, ground=399, root=268, L=207, W=142), dict(x=349, top=172, ground=397, L=207, W=142)],
    'wagon_cover': [dict(x=255, top=190, ground=498, root=462, rise=31, at=78, L=243, W=155), dict(x=348, top=193, ground=509, rise=28, at=88, L=243, W=155)],
    'cart_bread': [dict(x=248, top=152, ground=460, root=359, rise=42, at=61, L=197, W=126), dict(x=325, top=162, ground=472, rise=48, at=62, L=197, W=126)],
    'cart_soup': [dict(x=248, top=152, ground=460, root=359, rise=42, at=61, L=197, W=126), dict(x=325, top=162, ground=472, rise=48, at=62, L=197, W=126)],
    'cart_pies': [dict(x=264, top=170, ground=452, root=369, rise=30, at=75, L=217, W=135), dict(x=344, top=172, ground=464, rise=30, at=75, L=217, W=135)],
    'cart_fruit': [dict(x=260, top=165, ground=468, root=380, rise=30, at=69, L=226, W=139), dict(x=340, top=165, ground=464, rise=27, at=75, L=226, W=139)],
    'cart_spice': [dict(x=260, top=175, ground=466, root=389, rise=48, at=72, L=210, W=140), dict(x=332, top=175, ground=476, rise=48, at=70, L=210, W=140)],
    'stall_red': [dict(x=289, top=246, ground=485, rise=41, at=135, L=269, W=124, left=1), dict(x=201, top=221, ground=454, rise=60, at=84, L=230, W=150, left=0)],
}


def steep(c, q, left, front=False):
    """left: the long side runs up to the left. front: its long side straight across the screen instead (the end is folded away).
    Gives the turned picture and where the middle of its ground lies"""
    KL, KS, SL, SS, V = (1.414, .02, 0, .848, 1.155) if front else (.707, 1.225, .735, .424, 1.155)
    SH, VT = KS - KL, SL + SS  # how a point on the top moves for each step it lies further back: sideways, and up
    c = c.astype(np.float32)
    if left:
        c = c[:, ::-1].copy()
    h, w = c.shape[:2]
    x0 = w - 1 - q['x'] if left else q['x']
    yg, rise, at = q['ground'], q.get('rise', 0), q.get('at', 1)
    f = at / (at + rise)
    ox, oy = int(x0 * 1.25 + 260), int(yg * 1.2 + 330)
    W, Hh = ox + int((w - x0) * 1.1 + 200), oy + 230
    Y, X = np.mgrid[0:Hh, 0:W].astype(np.float32)
    X -= ox
    Y -= oy
    mx, my = np.full((Hh, W), -1, np.float32), np.full((Hh, W), -1, np.float32)
    best = np.full((Hh, W), 1e9, np.float32)
    for s, kx, ky in ((1, KL, SL), (-1, KS, SS)):
        sx, sy = X, Y  # solved by steps: the shift depends on the height, the height on the shift
        d = np.maximum(0, s * X / kx)
        if front and s < 0:
            continue
        for _ in range(60):
            v = (Y + ky * d) / V
            if front:
                t = q['top'] - yg - (rise * np.clip(d / at, 0, 1) if s < 0 else 0)
                v = np.where(v < t, t + (Y + ky * d - V * t) / (f * VT + (1 - f) * V), v)
            ramp = np.clip(d / 25, 0, 1)
            root = yg if s > 0 or 'root' not in q else yg + (q['root'] - yg) * ramp
            top = q['top'] - (rise * np.clip(d / at, 0, 1) if s < 0 else 0)
            up, dn = np.maximum(0, (top - yg) - v), np.maximum(0, v - (root - yg))
            shift = -SH * f * up + (0 if front else SH) * dn
            d = d * .5 + .5 * np.clip(s * (X - shift) / kx, -2, 2000)
        err = np.abs(s * kx * d + shift - X)
        ok = (d >= -.5) & (err < 1.5) & (err < best)
        best[ok] = err[ok]
        mx[ok], my[ok] = (x0 + s * d)[ok], (yg - .5 * d + v)[ok]
    if front:  # the corner of the roof that lies nearer the folded end: how far along it is comes from X, how far back from Y
        r = X / (-SH * f)
        z = V * (q['top'] - yg) - Y - (f * VT + (1 - f) * V) * r
        d = z / (SS + V * rise / at)
        d = np.where(d > at, (z - V * rise) / SS, d)
        ok = (r >= 0) & (d >= 0) & (best > 1e8)
        mx[ok], my[ok] = (x0 - d)[ok], (yg - .5 * d + q['top'] - yg - rise * np.clip(d / at, 0, 1) - r)[ok]
    p = c.copy()
    p[..., :3] *= p[..., 3:] / 255
    out = cv2.remap(p, mx, my, cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT)
    a = out[..., 3:]
    out[..., :3] = np.where(a > 2, out[..., :3] * 255 / np.maximum(a, 1), 0)
    gx, gy = ox + KL * q['L'] / 2 - KS * q['W'] / 2, oy - SL * q['L'] / 2 - SS * q['W'] / 2
    m = a[..., 0] > 60
    ys, xs = np.flatnonzero(m.any(1)), np.flatnonzero(m.any(0))
    out, gx, gy = out[ys[0]:ys[-1] + 1, xs[0]:xs[-1] + 1], gx - xs[0], gy - ys[0]
    if left:
        out, gx = out[:, ::-1], out.shape[1] - 1 - gx
    k = .96  # the straight view's scale
    return cv2.resize(out, None, fx=k, fy=k, interpolation=cv2.INTER_AREA), (gx * k, gy * k)


def turning(sheet):
    rgb = cv2.imread(os.path.join(HERE, 'src', sheet + '.jpg'))[..., ::-1]
    p = key(rgb)
    m = p[..., 3] > 100
    if sheet in FLAT:
        tex = os.path.join(HERE, '..', '..', 'game', 'tex')
        red = keep_inside(p.copy(), rgb)  # crimson is close to magenta
        for name, cells in zip(FLAT[sheet], three(p, m)):
            if sheet == 'turn_banners' or name == 'royal':
                cells = list(three(red, m))[FLAT[sheet].index(name)]
            if sheet == 'turn_banners':
                c = cells[1]
                save(os.path.join(tex, 'front_hang_%s.png' % name), cv2.resize(c, None, fx=.5, fy=.5, interpolation=cv2.INTER_AREA))
                print('hang_' + name, c.shape[1] // 2, c.shape[0] // 2)
                continue
            for side, c in (('front', cells[0]), ('back', cells[2])):
                a = c[..., 3] > 100
                hh, W = a.shape
                xs = np.arange(int(W * .1), int(W * .9))
                low = np.array([hh - 1 - a[::-1, x].argmax() for x in xs])
                k = np.polyfit(xs, np.maximum.accumulate(low) if low[-1] > low[0] else np.maximum.accumulate(low[::-1])[::-1], 1)[0]
                drop = abs(k) * W
                q = cv2.warpAffine(c, np.float32([[1, 0, 0], [-k, 1, (0 if k < 0 else drop)]]), (W, int(hh + drop) + 2), flags=cv2.INTER_LINEAR)
                r = np.flatnonzero((q[..., 3] > 100).sum(1) > W * .08)
                q = q[r[0]:r[-1] + 1]
                save(os.path.join(tex, 'front_gate_%s_%s.png' % (name, side)), cv2.resize(q, (256, round(256 * q.shape[0] / (W * 1.12))), interpolation=cv2.INTER_AREA))
                print('gate', name, side, round(float(k), 2), q.shape)
        return
    for (name, wrong, slant, straight), cells in zip(TURN[sheet], three(p, m)):
        at, mid = [], {}
        for i, c in enumerate(cells):
            if str(i + 1) in wrong:
                c = c[:, ::-1]
            cells[i] = c
        if name in STEEP:
            A, B = STEEP[name]
            a, b = cells[0], cells[2]
            cells[0], mid[0] = steep(a, A, A.get('left', 0))
            cells[2], mid[2] = steep(b, B, B.get('left', 1))
            if name == 'stall_red':  # its counter lies along the hexes, so its front points between two of their directions: slanted, slanted from behind, straight on, from behind
                (f, mf), (r, mr) = steep(a, A, 1, True), steep(b, B, 0, True)
                # each has one whole end: that half, and its mirror image. From behind, the counter shows between the posts
                f = f[:, :f.shape[1] // 2]
                f = np.hstack([f, f[:, ::-1]])
                r = r[:, r.shape[1] // 2:]
                r = np.hstack([r[:, ::-1], r])
                n = int(f.shape[0] * .575)
                desk = cv2.resize(f[n:], (r.shape[1] - 24, f.shape[0] - n), interpolation=cv2.INTER_AREA)
                under, y = r * 0, r.shape[0] - int(.848 * .96 * B['W']) - desk.shape[0]
                under[y:y + desk.shape[0], 12:-12] = desk
                al = r[..., 3:] / 255
                r = np.dstack([r[..., :3] * al + under[..., :3] * (1 - al), np.maximum(r[..., 3], under[..., 3])])
                mf, mr = (f.shape[1] / 2, mf[1]), (r.shape[1] / 2, mr[1])
                cells, mid = [cells[0], cells[2], f, r], {0: mid[0], 1: mid[2], 2: mf, 3: mr}
        for i, c in enumerate(cells):
            solid = cv2.morphologyEx((c[..., 3] > 100).astype(np.uint8), cv2.MORPH_OPEN, np.ones((33, 33), np.uint8))  # without handles, poles and ropes
            if name in ('handcart', 'wagon_cover', 'cart_pies', 'cart_fruit', 'cart_soup', 'cart_bread', 'cart_spice', 'winch', 'winch_iron'):
                xs = np.flatnonzero(solid.any(0))
            else:
                xs = np.flatnonzero((c[-c.shape[0] // 3:, :, 3] > 100).any(0))
            at.append(mid[i] if i in mid else ((xs[0] + xs[-1]) / 2, c.shape[0] - (xs[-1] - xs[0]) * (straight if i == 1 else slant)))
        k = min(1, (330 if name in ('arch', 'gatehouse') or name in STEEP else H) / max(c.shape[0] for c in cells))
        up = max(y for _, y in at) * k
        dn = max(c.shape[0] - y for c, (_, y) in zip(cells, at)) * k
        half = max(max(x, c.shape[1] - x) for c, (x, _) in zip(cells, at)) * k
        w, h = 2 * int(half + 2), int(up + dn + 2)
        strip = np.zeros((h, w * len(cells), 4), np.float32)
        for i, (c, (x, y)) in enumerate(zip(cells, at)):
            c = cv2.resize(c, None, fx=k, fy=k, interpolation=cv2.INTER_AREA)
            X, Y = round(w / 2 - x * k), round(up - y * k)
            X, Y = max(0, min(X, w - c.shape[1])), max(0, min(Y, h - c.shape[0]))
            strip[Y:Y + c.shape[0], i * w + X:i * w + X + c.shape[1]] = c
        save(os.path.join(OUT, name + '.png'), strip)
        print("%s:[%d,%d,%.3f]," % (name, w, h, up / h))
        if name == 'fountain':  # its pillar alone, painted again over whoever wades behind it
            top = strip * 0
            for i, (c, (x, y)) in enumerate(zip(cells, at)):
                yy, xx = np.mgrid[0:c.shape[0], 0:c.shape[1]].astype(np.float32)
                mid = np.flatnonzero(c[:12, :, 3].max(0) > 100).mean()
                dx, t = np.abs(xx - mid), yy
                m2 = (t < 88) & (dx < 48) | (((xx - mid) / 79) ** 2 + ((t - 118) / 44) ** 2 < 1) | (t > 100) & (t < 232) & (dx < 47)
                m2 |= (t > 118) & (t < 205) & (np.abs(dx - 72) < 6)  # and the water that falls from the bowl
                q = c * m2[..., None]
                q = cv2.resize(q, None, fx=k, fy=k, interpolation=cv2.INTER_AREA)
                X, Y = max(0, min(round(w / 2 - x * k), w - q.shape[1])), max(0, min(round(up - y * k), h - q.shape[0]))
                top[Y:Y + q.shape[0], i * w + X:i * w + X + q.shape[1]] = q
            save(os.path.join(OUT, 'fountain_top.png'), top)
        if name == 'stall_red':  # and a blue one
            r, g, b = strip[..., 0].copy(), strip[..., 1].copy(), strip[..., 2].copy()
            red = (g < r * .47) & (r > 90)
            strip[red] = np.dstack([b * .75, r * .24 + g * .55, r * .72, strip[..., 3]])[red]
            save(os.path.join(OUT, 'stall_blue.png'), strip)


def main():
    os.makedirs(OUT, exist_ok=True)
    only = sys.argv[1:]
    for sheet in [s for s in [*TURN, *FLAT] if not only or s in only]:
        turning(sheet)
    for sheet, (n, rows) in SHEETS.items():
        if only and sheet not in only:
            continue
        rgb = cv2.imread(os.path.join(HERE, 'src', sheet + '.jpg'))[..., ::-1]
        p = key(rgb)
        if sheet == 'walls':
            p = keep_inside(p, rgb)
        if sheet == 'relics':
            p = glazed(p, rgb)
        m = p[..., 3] > 100
        if sheet == 'furniture':
            flats(p, m, rows)
        for (name, tall, mid), (y0, y1) in zip(rows, row_bands(m, len(rows))):
            if not tall:
                continue
            if name in ('sk_banner', 'sk_shields'):  # crimson is close to magenta
                c = rgb[y0:y1].astype(np.int16)
                red = (c[..., 0] > 70) & (c[..., 2] < c[..., 0] * .5)
                p[y0:y1][red] = np.dstack([c, np.full(c.shape[:2], 255)])[red]
            cells = []
            if mid == 'same':
                half = max(max(abs(x - (i + .5) * p.shape[1] / n) for x in b) for i, b in enumerate(bands(m[y0:y1].any(0), n)))
                cells = [p[y0:y1, max(0, int(c - half - 1)):int(c + half + 1)] for c in ((i + .5) * p.shape[1] / n for i in range(n))]
            for x0, x1 in bands(m[y0:y1].any(0), n) if mid != 'same' else ():
                ys = np.flatnonzero(m[y0:y1, x0:x1].any(1))
                cells.append(p[y0 + ys[0]:y0 + ys[-1] + 1, x0:x1])
            k = min(1, (170 if sheet == 'furniture' or name.startswith('sk_') else 330 if sheet == 'walls' else H) / max(c.shape[0] for c in cells))
            out = []
            for c in cells:
                c = cv2.resize(c, (round(c.shape[1] * k), round(c.shape[0] * k)), interpolation=cv2.INTER_AREA if k < 1 else cv2.INTER_CUBIC)
                foot = np.flatnonzero((c[-max(4, int(c.shape[0] * .1)):, :, 3] > 100).any(0))
                out.append((c, (foot[0] + foot[-1]) / 2 if mid == 'foot' else c.shape[1] / 2))
            w = 2 * int(max(max(x, c.shape[1] - x) for c, x in out) + 2)
            h = max(c.shape[0] for c, _ in out)
            strip = np.zeros((h, w * n, 4), np.float32)
            for i, (c, x) in enumerate(out):
                x = i * w + round(w / 2 - x)
                strip[h - c.shape[0]:, x:x + c.shape[1]] = c
            if name == 'wall_cloth':  # a fifth, violet, for the Synod: the blue one dyed
                f = strip[:, w:2 * w].copy()
                blue = f[..., 2] > f[..., 0] * 1.15
                f[blue] = np.dstack([f[..., 2] * .72, f[..., 1] * .62, f[..., 2] * .95, f[..., 3]])[blue]
                strip = np.hstack([strip, f])
            save(os.path.join(OUT, name + '.png'), strip)
            print(name, n, w, h)
            if name == 'boulder':
                save(os.path.join(OUT, 'boulder_snow.png'), snowy(strip, np.random.default_rng(3)))


if __name__ == '__main__':
    main()
