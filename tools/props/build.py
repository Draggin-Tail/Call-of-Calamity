"""Cuts the prop sheets made in Google Gemini (src/*.jpg, one prop a row, its versions side by side, on magenta) into strips:
game/props/<name>.png, equal frames, each prop standing on the middle of its frame's bottom edge. 112 px in a strip = one hex unit
on the board, so the size of a prop is set here (H: height of the row's tallest version, in hex units) and nowhere else.
python3 tools/props/build.py"""
import os
import cv2
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', '..', 'game', 'props')
UNIT = 112
# sheet: (versions a row, [(name, height, what to centre: 'foot' the trunk or post, 'box' the whole picture)])
SHEETS = {
    'nature': (6, [('oak', 2.35, 'foot'), ('pine', 2.4, 'foot'), ('birch', 2.35, 'foot'), ('dead', 2.1, 'foot'), ('boulder', 1.35, 'box'),
                   ('reeds', 1.35, 'box'), ('stump', .95, 'box'), ('bush', .75, 'box'), ('snowpine', 2.4, 'foot')]),
    'camp': (4, [('crates', 1.4, 'box'), ('barrels', 1.15, 'box'), ('brazier', 1.4, 'box'), ('tent', 1.6, 'box'), ('banner', 2.1, 'foot'),
                 ('signpost', 1.7, 'foot'), ('lantern', 2.1, 'foot'), ('hay', 1.4, 'box'), ('logs', 1.15, 'box')]),
    'ruins': (4, [('pillar', 1.6, 'box'), ('column', 2.1, 'box'), ('grave', 1.15, 'box'), ('bones', .8, 'box'), ('standing', 1.9, 'box'),
                  ('obelisk', 2.1, 'box'), ('cairn', 1.45, 'box'), ('ice', 1.75, 'box'), ('crystal', 1.4, 'box')]),
    'furniture': (4, [('table', 1.2, 'box'), ('table_rough', 1.15, 'box'), ('table_round', 1.15, 'box'), ('table_stone', 1.1, 'box'),
                      ('armchair', 1.35, 'box'), ('chair', 1.2, 'box'), ('stool', .75, 'box'), ('rug', None, 0), ('rug_round', None, 0)]),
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


def main():
    os.makedirs(OUT, exist_ok=True)
    for sheet, (n, rows) in SHEETS.items():
        p = key(cv2.imread(os.path.join(HERE, 'src', sheet + '.jpg'))[..., ::-1])
        m = p[..., 3] > 100
        for (name, tall, mid), (y0, y1) in zip(rows, row_bands(m, len(rows))):
            if not tall:
                continue
            cells = []
            for x0, x1 in bands(m[y0:y1].any(0), n):
                ys = np.flatnonzero(m[y0:y1, x0:x1].any(1))
                cells.append(p[y0 + ys[0]:y0 + ys[-1] + 1, x0:x1])
            k = tall * UNIT / max(c.shape[0] for c in cells)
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
            save(os.path.join(OUT, name + '.png'), strip)
            print(name, n, w, h)
            if name == 'boulder':
                save(os.path.join(OUT, 'boulder_snow.png'), snowy(strip, np.random.default_rng(3)))


if __name__ == '__main__':
    main()
