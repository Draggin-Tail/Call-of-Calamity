"""Board textures from the pictures made in Google Gemini (src/*.jpg, 2x2 squares): game/tex/<name>.png, 256 px, each repeating without a seam.
Also the doors and windows of the houses: game/tex/front_<name>.png. python3 tools/tex/build.py"""
import os
import cv2
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', '..', 'game', 'tex')
SRC = {}


def src(name):
    if name not in SRC:
        SRC[name] = cv2.imread(os.path.join(HERE, 'src', name + '.jpg')).astype(np.float32)
    return SRC[name]


def quad(name, n, box=(4, 4, 1020, 1020)):
    x0, y0, x1, y1 = box
    oy, ox = n // 2 * 1024, n % 2 * 1024
    return src(name)[oy + y0:oy + y1, ox + x0:ox + x1]


def level(a, k):
    """takes out slow changes of light, so the repeat doesn't show as bands (k: how much of them)"""
    h, w = a.shape[:2]
    s = cv2.resize(a, (32, 32), interpolation=cv2.INTER_AREA)
    low = cv2.resize(cv2.GaussianBlur(np.tile(s, (3, 3, 1)), (0, 0), 5), (3 * w, 3 * h), interpolation=cv2.INTER_LINEAR)[h:2 * h, w:2 * w]
    return a - (low - a.mean((0, 1))) * k


def seam(a, ov):
    """joins the left edge to the right one along the least visible path through an overlap of ov px"""
    w = a.shape[1]
    L, R = a[:, :ov], a[:, w - ov:]
    e = cv2.GaussianBlur(((L - R) ** 2).sum(2), (0, 0), 2)
    c = e.copy()
    for y in range(1, len(c)):
        p = np.pad(c[y - 1], 1, constant_values=1e12)
        c[y] += np.minimum(np.minimum(p[:-2], p[1:-1]), p[2:])
    path = np.zeros(len(c), int)
    path[-1] = c[-1].argmin()
    for y in range(len(c) - 2, -1, -1):
        lo = max(0, path[y + 1] - 1)
        path[y] = lo + c[y, lo:path[y + 1] + 2].argmin()
    m = np.clip((np.arange(ov)[None] - path[:, None]) / 6 + .5, 0, 1)[..., None]  # 0: still the right edge, 1: the left
    return np.hstack([R * (1 - m) + L * m, a[:, ov:w - ov]])


def save(name, a, size=256, colours=96):
    a = cv2.resize(np.clip(a, 0, 255).astype(np.uint8), (size, size), interpolation=cv2.INTER_AREA)
    Image.fromarray(a[..., ::-1]).quantize(colours, dither=0).save(os.path.join(OUT, name + '.png'))


# the light and dark of each ground, stretched toward the props' (they have about five times as much; user, 2026-12-25), and its colour with it
PUNCH = {'grass': 2.3, 'grass_dry': 1.4, 'grass_dark': 1.35, 'grass_wet': 1.8, 'dirt': 2.6, 'dirt_dark': 1.9, 'mud': 1.7, 'sand': 1.6, 'snow': 1.8, 'stone': 2, 'stone_dark': 1.6, 'ash': 1.8, 'cliff_stone': 1.3, 'cobble': 1.35, 'wall': 1.3, 'planks': 1.35, 'ashlar': 1.15}


def punch(name, a):
    k = PUNCH.get(name)
    if not k:
        return a
    a = cv2.resize(a, (256, 256), interpolation=cv2.INTER_AREA)
    lab = cv2.cvtColor(np.clip(a / 255, 0, 1).astype(np.float32), cv2.COLOR_BGR2LAB)
    m = np.median(lab[..., 0])
    d = (lab[..., 0] - m) * k
    lab[..., 0] = np.clip(m + np.where(d > 0, 26 * np.tanh(d / 26), 34 * np.tanh(d / 34)), 0, 100)
    lab[..., 1:] *= .88 if name == 'grass_dry' else 1.08
    return cv2.cvtColor(lab, cv2.COLOR_LAB2BGR) * 255


def tex(name, a, blend='', flat=.5, tint=None):
    a = level(a, flat)
    if 'h' in blend:
        a = seam(a, 150)
    if 'v' in blend:
        a = seam(a.transpose(1, 0, 2), 150).transpose(1, 0, 2)
    if tint:
        a = tint(a)
    save(name, punch(name, a))


def mul(r, g, b, sat=1):
    def f(a):
        grey = a.mean(2, keepdims=True)
        return (grey + (a - grey) * sat) * np.array([b, g, r], np.float32)
    return f


def glow(a):
    """lava must read as danger from afar: wider, brighter cracks and a red light on the crust"""
    hot = np.clip((a[..., 2:3] - 110) / 110, 0, 1) * np.clip((a[..., 2:3] - a[..., :1]) / 60, 0, 1)
    wide = cv2.GaussianBlur(cv2.dilate(hot, np.ones((17, 17))), (0, 0), 3)[..., None]
    far = cv2.GaussianBlur(hot, (0, 0), 34)[..., None]
    a = a * 1.1 + far * np.array([10, 70, 250], np.float32) * 1.5
    return a * (1 - wide) + wide * (np.array([24, 110, 246], np.float32) + hot * np.array([40, 90, 9], np.float32))


def front(name, sheet, box, arch=0):
    """a door or window; arch: how far down (share of the height) its round top reaches"""
    x0, y0, x1, y1 = box
    a = src(sheet)[y0:y1, x0:x1]
    h, w = a.shape[:2]
    m = np.full((h, w), 255, np.uint8)
    if arch:
        r = int(h * arch)
        m[:r] = 0
        cv2.ellipse(m, (w // 2, r), (w // 2, r), 0, 180, 360, 255, -1)
    s = 200 / h
    q = cv2.resize(np.dstack([a, m.astype(np.float32)]), (round(w * s), 200), interpolation=cv2.INTER_AREA).clip(0, 255).astype(np.uint8)
    Image.fromarray(q[..., [2, 1, 0, 3]]).quantize(128, method=Image.Quantize.FASTOCTREE, dither=0).save(os.path.join(OUT, 'front_' + name + '.png'))


def main():
    G, D = 'ground_grass', 'ground_dirt'
    tex('grass', quad(G, 0), flat=.8)
    tex('grass_dry', quad(G, 1))
    tex('grass_dark', quad(G, 2), flat=.7)
    tex('grass_wet', quad(G, 3), flat=.7)
    tex('dirt', quad(D, 0), 'hv', flat=.8)
    tex('dirt_dark', quad(D, 1))
    tex('mud', quad(D, 2), 'h', flat=.8)
    tex('sand', quad(D, 3), flat=.7)
    tex('snow', quad('ground_snow', 0), 'hv', flat=.9)
    tex('stone', quad('ground_stone_b', 1), 'hv', flat=.8)
    tex('stone_dark', quad('ground_stone_a', 2), 'hv', flat=.8)
    tex('ash', quad('ground_stone_a', 3), 'hv', flat=.8, tint=mul(.8, .78, .76))
    tex('cliff_stone', quad('cliff', 0))
    tex('cobble', quad('built', 1))
    tex('planks', quad('built', 2, (0, 0, 1024, 1024)))
    tex('wall', quad('built', 3, (0, 0, 1024, 1024)))
    W = 'water_lava_roofs'
    tex('water', quad(W, 0), 'hv', flat=1)
    tex('lava', glow(quad(W, 1)), flat=0)
    roof = quad(W, 2, (0, 96, 1020, 948))
    tex('rooftile', roof)
    tex('slate', roof, tint=mul(.78, .92, 1.12, .28))
    tex('thatch', quad(W, 3, (0, 0, 1024, 1024)))
    tex('ashlar', src('house_stone')[2:514, 690:1290], 'h', tint=mul(.96, .95, .95, .8))
    tex('brick', quad('house_stone', 3, (0, 0, 1024, 1024)))
    tex('siding', quad('house_timber', 2, (0, 0, 1024, 1024)), 'h')
    tex('logs', quad('house_timber', 2, (0, 0, 1024, 1024)).transpose(1, 0, 2), 'v', tint=mul(.68, .62, .58))
    tex('shingle', quad('house_wood', 3, (0, 0, 1024, 1024)), 'h', tint=mul(.66, .56, .5, .9))
    for n, t in (('plaster', (222, 206, 168)), ('plaster2', (226, 208, 166)), ('awning_red', None), ('awning_blue', None)):  # the old ones, in larger pixels
        a = cv2.imread(os.path.join(HERE, 'old', n + '.png')).astype(np.float32)
        a = cv2.resize(level(a, .85) if t else a, (64, 64), interpolation=cv2.INTER_AREA)
        if t:
            g = a.mean(2, keepdims=True)
            a = np.array(t[::-1], np.float32) + (g - g.mean()) * .55
        save(n, cv2.resize(a, (256, 256), interpolation=cv2.INTER_NEAREST), colours=24)
    front('window', 'house_timber', (367, 424, 657, 808))
    front('door', 'house_timber', (1328, 408, 1744, 1022))
    front('shutters', 'house_wood', (255, 295, 768, 776))
    front('arch_window', 'house_stone', (342, 270, 688, 712), .42)
    front('arch_door', 'house_stone', (1286, 262, 1790, 1022), .33)


if __name__ == '__main__':
    main()
