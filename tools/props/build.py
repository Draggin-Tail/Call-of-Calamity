"""Cuts the prop sheets made in Google Gemini (src/*.jpg, one prop a row, its versions side by side, on magenta) into strips:
game/props/<name>.png, equal frames, each prop standing on the middle of its frame's bottom edge. How tall each stands on the board is set in PICS (props.js), not here; H below only caps the strip's height in pixels.
python3 tools/props/build.py"""
import os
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
    'camp': (4, [('crates', 1, 'box'), ('barrels', 1, 'box'), ('brazier', 1, 'box'), ('tent', 1, 'box'), ('banner', 1, 'foot'),
                 ('signpost', 1, 'foot'), ('lantern', 1, 'foot'), ('hay', 1, 'box'), ('logs', 1, 'box')]),
    'ruins': (4, [('pillar', 1, 'box'), ('column', 1, 'box'), ('grave', 1, 'box'), ('bones', 1, 'box'), ('standing', 1, 'box'),
                  ('obelisk', 1, 'box'), ('cairn', 1, 'box'), ('ice', 1, 'box'), ('crystal', 1, 'box')]),
    'furniture': (4, [('table', 1, 'box'), ('table_rough', 1, 'box'), ('table_round', 1, 'box'), ('table_stone', 1, 'box'),
                      ('armchair', 1, 'box'), ('chair', 1, 'box'), ('stool', 1, 'box'), ('rug', None, 0), ('rug_round', None, 0)]),
    # seen straight on: furniture for the story rooms, and what hangs on or stands against their walls (rooms.js)
    'floor': (4, [('altar', 1, 'box'), ('pew', 1, 'box'), ('lectern', 1, 'box'), ('candles', 1, 'box'), ('throne', 1, 'box'), ('cupboard', 1, 'box')]),
    'walls': (4, [('wall_shelf', 1, 'box'), ('wall_hearth', 1, 'box'), ('wall_night', 1, 'box'), ('wall_glass', 1, 'box'), ('wall_cloth', 1, 'box'), ('wall_door', 1, 'box')]),
    'wagons': (3, [('cart', 1, 'box'), ('wagon', 1, 'box'), ('wagon2', 1, 'box')]),
}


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


def main():
    os.makedirs(OUT, exist_ok=True)
    for sheet, (n, rows) in SHEETS.items():
        rgb = cv2.imread(os.path.join(HERE, 'src', sheet + '.jpg'))[..., ::-1]
        p = key(rgb)
        if sheet == 'walls':
            p = keep_inside(p, rgb)
        m = p[..., 3] > 100
        if sheet == 'furniture':
            flats(p, m, rows)
        for (name, tall, mid), (y0, y1) in zip(rows, row_bands(m, len(rows))):
            if not tall:
                continue
            cells = []
            for x0, x1 in bands(m[y0:y1].any(0), n):
                ys = np.flatnonzero(m[y0:y1, x0:x1].any(1))
                cells.append(p[y0 + ys[0]:y0 + ys[-1] + 1, x0:x1])
            k = min(1, (170 if sheet == 'furniture' else 330 if sheet == 'walls' else H) / max(c.shape[0] for c in cells))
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
