#!/usr/bin/env python3
"""Board sprites from Google (Gemini) pose sheets: design/art_replacement_google.md in the Project.

A source picture is a 4x4 grid on magenta (#FF00FF). Rows 1-2 are the front (facing bottom left), rows 3-4 the back (facing top right):
  stand, step, passing, other step / wind-up, strike, hit, down.
Out: game/sprites/key/<race>/{ally,enemy}/<look>.png, the same 4x4 grid in 300 px cells. The point between the feet of every pose
sits at ANCHOR in its cell; sprites.js puts that point on the hex centre. The enemy sheet turns the grey-blue cloth red.
Run: python3 tools/key_sprites/build.py
"""
import os
import cv2
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', '..', 'game', 'sprites', 'key')
CELL, ANCHOR, TALL = 300, (150, 252), 240          # TALL: height of the standing front figure in the cell
LOOKS = {
    ('wood_elf', 'warrior_f'): {'src': 'wood_elf_warrior_f.jpg', 'swap': {(1, 0): 'wood_elf_warrior_f_windup.png'}},
}


def cut(path):
    """{(row, col): RGBA figure}"""
    a = np.array(Image.open(path).convert('RGB')).astype(np.float32)
    H, W = a.shape[:2]
    k = np.minimum(a[..., 0], a[..., 2]) - a[..., 1]                      # how magenta
    m = (k < 70).astype(np.uint8)
    n, lab, st, _ = cv2.connectedComponentsWithStats(m, connectivity=8)
    out = {}
    for i in range(1, n):
        x, y, w, h, area = [int(v) for v in st[i]]
        if area < W * H / 2700:
            continue
        M = (lab == i)[y:y + h, x:x + w]
        p, q = a[y:y + h, x:x + w].copy(), k[y:y + h, x:x + w]
        er = lambda s: cv2.erode(M.astype(np.uint8), np.ones((s, s), np.uint8), borderValue=0) > 0
        e = np.clip(q - 6, 0, None) * (M & ~er(3))                         # take the background's tint off the edge
        p[..., 0] -= e
        p[..., 2] -= e
        warm = M & ~er(9) & (p[..., 0] > p[..., 1] + 25)
        p[..., 2] = np.where(warm, np.minimum(p[..., 2], p[..., 1] * .78), p[..., 2])
        out[(int((y + h / 2) // (H / 4)), int((x + w / 2) // (W / 4)))] = np.dstack([np.clip(p, 0, 255), M * 255.]).astype(np.uint8)
    assert len(out) == 16, f'{path}: {len(out)} figures'
    return out


def stands_at(f, lying):
    """the point of the figure that belongs on the hex centre"""
    al = f[..., 3] > 0
    H, W = al.shape
    if lying:
        return W / 2, H * .62
    band = al.copy()
    band[:int(H * .90)] = False                                            # the boots: one or two blobs
    n, _, st, _ = cv2.connectedComponentsWithStats(band.astype(np.uint8))
    b = [s for s in st[1:] if s[4] > 60]
    x = (min(s[0] for s in b) + max(s[0] + s[2] for s in b)) / 2
    y = np.mean([s[1] + s[3] for s in b]) - H * .02
    return x, y


def red_cloth(f):
    o = f.copy()
    L = cv2.cvtColor(np.ascontiguousarray(f[..., :3]), cv2.COLOR_RGB2HSV).astype(np.float32)
    h, s = L[..., 0].copy(), L[..., 1].copy()
    w = np.clip((s - 30) / 18, 0, 1) * ((h > 84) & (h < 125))               # cloth; steel is greyer
    L[..., 0] = np.where(w > 0, 177, h)
    L[..., 1] = np.where(w > 0, np.clip(s * 1.7 + 40, 0, 200), s)
    r = cv2.cvtColor(np.clip(L, 0, 255).astype(np.uint8), cv2.COLOR_HSV2RGB)
    o[..., :3] = (f[..., :3] * (1 - w[..., None]) + r * w[..., None]).astype(np.uint8)
    return o


def build(race, look, d):
    figs = cut(os.path.join(HERE, 'src', d['src']))
    for k, p in d.get('swap', {}).items():
        figs[k] = np.array(Image.open(os.path.join(HERE, 'src', p)).convert('RGBA'))
    s = TALL / figs[(0, 0)].shape[0]
    sheets = {t: Image.new('RGBA', (CELL * 4, CELL * 4)) for t in ('ally', 'enemy')}
    for (r, c), f in figs.items():
        ax, ay = stands_at(f, c == 3 and r % 2)
        for t, sh in sheets.items():
            g = red_cloth(f) if t == 'enemy' else f
            im = Image.fromarray(g).convert('RGBa').resize((round(g.shape[1] * s), round(g.shape[0] * s)), Image.LANCZOS).convert('RGBA')
            x, y = round(ANCHOR[0] - ax * s), round(ANCHOR[1] - ay * s)
            assert x >= 1 and y >= 1 and x + im.width < CELL and y + im.height < CELL, (look, r, c, x, y, im.size)
            sh.paste(im, (c * CELL + x, r * CELL + y))
    for t, sh in sheets.items():
        p = os.path.join(OUT, race, t, look + '.png')
        os.makedirs(os.path.dirname(p), exist_ok=True)
        sh.quantize(256, method=Image.FASTOCTREE, dither=0).save(p, optimize=True)
        print(os.path.relpath(p), os.path.getsize(p) // 1024, 'KB')


def sword():
    """game/sprites/key/weapon/sword.png: points right; the grip's middle is at (16, 13) of 132 x 27"""
    W, H, z = 44, 9, 3
    im = Image.new('RGBA', (W, H))
    C = dict(o=(38, 26, 28), w=(226, 226, 220), m=(168, 170, 172), d=(108, 110, 118), g=(206, 160, 78), G=(140, 96, 44), b=(110, 66, 40), B=(74, 42, 28))
    art = ['.........oo',
           '.........ogo',
           '.........ogoooooooooooooooooooooooooooo',
           'ooooooooooGowwwwwwwwwwwwwwwwwwwwwwwwwwwoo',
           'ogobBbBbBogommmmmmmmmmmmmmmmmmmmmmmmmmmmwwo',
           'oGobBbBbBoGodddddddddddddddddddddddddddoo',
           'ooooooooooGoooooooooooooooooooooooooooo',
           '.........oGo',
           '.........oo']
    for y, r in enumerate(art):
        for x, ch in enumerate(r[:W]):
            if ch != '.':
                im.putpixel((x, y), C[ch] + (255,))
    p = os.path.join(OUT, 'weapon', 'sword.png')
    os.makedirs(os.path.dirname(p), exist_ok=True)
    im.resize((W * z, H * z), 0).save(p)


if __name__ == '__main__':
    sword()
    for (race, look), d in LOOKS.items():
        build(race, look, d)
