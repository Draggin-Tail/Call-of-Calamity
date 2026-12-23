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
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', '..', 'game', 'sprites', 'key')
CELL, ANCHOR, TALL = 300, (150, 252), 240          # TALL: height of the standing front figure in the cell
LOOKS = {
    ('wood_elf', 'warrior_f'): {'src': 'wood_elf_warrior_f.jpg', 'swap': {(1, 0): 'wood_elf_warrior_f_windup.png'}},
    ('human', 'squire'): {'src': 'human_squire.jpg', 'mirror': 'short'},
    ('human', 'squire_f'): {'src': 'human_squire_f.jpg', 'mirror': 'long'},
    ('human', 'scout'): {'src': 'human_scout.jpg', 'mirror': 'short', 'green': True},
    ('human', 'scout_f'): {'src': 'human_scout_f.jpg', 'mirror': 'long', 'green': True},
}


def cut_one(rgb):
    """the one figure of a picture and where it is"""
    r, xy = figures(rgb)
    k = max(r, key=lambda i: r[i].shape[0] * r[i].shape[1])
    return r[k], xy[k]


def cut(path):
    """{(row, col): RGBA figure}"""
    out, _ = figures(np.array(Image.open(path).convert('RGB')))
    assert len(out) == 16, f'{path}: {len(out)} figures'
    return out


def figures(rgb):
    a = rgb.astype(np.float32)
    H, W = a.shape[:2]
    k = np.minimum(a[..., 0], a[..., 2]) - a[..., 1]                      # how magenta
    m = (k < 70).astype(np.uint8)
    n, lab, st, _ = cv2.connectedComponentsWithStats(m, connectivity=8)
    out, at = {}, {}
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
        key = (int((y + h / 2) // (H / 4)), int((x + w / 2) // (W / 4)))
        at[key] = (x, y)
        out[key] = np.dstack([np.clip(p, 0, 255), M * 255.]).astype(np.uint8)
    return out, at


# Gemini keeps raising the wrong fist in the front wind-up (row 2, figure 1), always in the same pose. 'mirror' turns the body around
# the neck, so the sword arm goes up, and keeps the head, which looks at the target. Points are for a 2048 px picture.
NECK = 251
HEAD_L = [(260, 712), (252, 720), (230, 721), (210, 718), (196, 708), (180, 690), (170, 650), (175, 600), (290, 600)]
HEAD = {'long': HEAD_L + [(290, 646), (304, 662), (302, 684), (290, 699), (270, 704)],          # a bun, or hair over the ears
        'short': HEAD_L + [(290, 650), (285, 672), (279, 686), (270, 694), (262, 702)]}


def mirror_windup(path, hair):
    a = np.array(Image.open(path).convert('RGB').resize((2048, 2048), Image.LANCZOS))
    box = (0, 512, 512, 1024)
    cell = a[box[1]:box[3], box[0]:box[2]]
    sheet = np.full((2048, 2048, 3), (255, 0, 255), np.uint8)
    sheet[box[1]:box[3], box[0]:box[2]] = cell
    f, (fx, fy) = cut_one(sheet)
    full = np.zeros((512, 700, 4), np.uint8)                                # room to turn; x is shifted by 100
    full[fy - 512:fy - 512 + f.shape[0], fx + 100:fx + 100 + f.shape[1]] = f
    m = Image.new('L', (700, 512))
    ImageDraw.Draw(m).polygon([(x + 100, y - 512) for x, y in HEAD[hair]], fill=255)
    m = (np.array(m) > 0) & (full[..., 3] > 0)
    c = NECK + 100
    idx = 2 * c - np.arange(700)
    ok = (idx >= 0) & (idx < 700)
    body = np.zeros_like(full)
    body[:, ok] = full[:, idx[ok]]
    mm = np.zeros_like(m)
    mm[:, ok] = m[:, idx[ok]]
    gone = cv2.dilate(mm.astype(np.uint8), np.ones((3, 3), np.uint8)) > 0
    body[gone, 3] = 0
    hole = gone & ~m & (np.arange(512)[:, None] > 176 + .42 * np.clip(np.arange(700)[None] - c - 8, 0, None))                 # where the turned chin was: cloth from around it
    hole &= cv2.morphologyEx((body[..., 3] > 0).astype(np.uint8), cv2.MORPH_CLOSE, np.ones((41, 41), np.uint8)) > 0
    src = body[..., :3].copy()
    bad = ((body[..., 3] == 0)).astype(np.uint8)
    d, lab = cv2.distanceTransformWithLabels(bad, cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)
    ys, xs = np.where(bad == 0)
    mp = np.zeros((lab.max() + 1, 2), int)
    mp[lab[ys, xs]] = np.c_[ys, xs]
    q = mp[lab]
    body[hole, :3] = src[q[..., 0], q[..., 1]][hole]
    body[hole, 3] = 255
    body[m] = full[m]
    n, lab, st, _ = cv2.connectedComponentsWithStats((body[..., 3] > 0).astype(np.uint8), connectivity=4)
    body[lab != 1 + st[1:, 4].argmax()] = 0
    ys, xs = np.where(body[..., 3] > 0)
    return body[ys.min():ys.max() + 1, xs.min():xs.max() + 1]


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


def red_cloth(f, green):
    """the enemy's copy: grey-blue cloth turns red, or the green cloak where there is one"""
    o, a = f.copy(), f[..., 3:].astype(np.float32) / 255
    rgb = np.ascontiguousarray(f[..., :3])
    soft = (cv2.GaussianBlur(rgb * a, (0, 0), 5) / np.maximum(cv2.GaussianBlur(a, (0, 0), 5)[..., None], .01)).clip(0, 255).astype(np.uint8)
    hs = cv2.cvtColor(soft, cv2.COLOR_RGB2HSV).astype(np.float32)            # judged on a blurred copy, so cloth turns in whole areas
    w = np.clip((hs[..., 1] - 24) / 9, 0, 1) * ((hs[..., 0] > 84) & (hs[..., 0] < 125))
    if green:
        # a green cloak turns instead of the tunic
        w = np.clip((hs[..., 1] - 58) / 20, 0, 1) * ((hs[..., 0] > 38) & (hs[..., 0] <= 90))
    L = cv2.cvtColor(rgb, cv2.COLOR_RGB2HSV).astype(np.float32)
    s = L[..., 1].copy()
    skin = (L[..., 0] < 22) & (s > 60)                                       # skin and leather stay
    w = np.where(skin, 0, w)
    L[..., 0], L[..., 1] = 177, np.clip(s * .9 + 78, 0, 200)
    L[..., 2] *= .95
    r = cv2.cvtColor(np.clip(L, 0, 255).astype(np.uint8), cv2.COLOR_HSV2RGB)
    o[..., :3] = (rgb * (1 - w[..., None]) + r * w[..., None]).astype(np.uint8)
    return o


def build(race, look, d):
    figs = cut(os.path.join(HERE, 'src', d['src']))
    for k, p in d.get('swap', {}).items():
        figs[k] = np.array(Image.open(os.path.join(HERE, 'src', p)).convert('RGBA'))
    if d.get('mirror'):
        figs[(1, 0)] = mirror_windup(os.path.join(HERE, 'src', d['src']), d['mirror'])
    s = TALL / figs[(0, 0)].shape[0]
    sheets = {t: Image.new('RGBA', (CELL * 4, CELL * 4)) for t in ('ally', 'enemy')}
    for (r, c), f in figs.items():
        ax, ay = stands_at(f, c == 3 and r % 2)
        for t, sh in sheets.items():
            g = red_cloth(f, d.get('green')) if t == 'enemy' else f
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
