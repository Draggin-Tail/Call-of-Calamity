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


FINE = {'bank', 'bank_dark', 'ashlar', 'wall', 'cliff_stone', 'dirt', 'dirt_dark', 'stone', 'stone_dark', 'mud', 'brick', 'siding', 'logs'}  # what stands upright beside the props is kept twice as sharp (user, 2026-12-25)


def save(name, a, size=0, colours=0):
    size, colours = size or (512 if name in FINE else 256), colours or (128 if name in FINE else 96)
    a = cv2.resize(np.clip(a, 0, 255).astype(np.uint8), (size, size), interpolation=cv2.INTER_AREA)
    Image.fromarray(a[..., ::-1]).quantize(colours, dither=0).save(os.path.join(OUT, name + '.png'))


# the light and dark of each ground, stretched toward the props' (they have about five times as much; user, 2026-12-25), and its colour with it
PUNCH = {'grass': 2.3, 'grass_dry': 1.4, 'grass_dark': 1.35, 'grass_wet': 1.8, 'dirt': 2.6, 'dirt_dark': 1.9, 'mud': 1.7, 'sand': 1.6, 'snow': 1.8, 'stone': 2, 'stone_dark': 1.6, 'ash': 1.8, 'cliff_stone': 1.7, 'cobble': 1.35, 'wall': 1.6, 'planks': 1.35, 'ashlar': 1.7, 'logs': 1.4, 'siding': 1.3}


def punch(name, a):
    k = PUNCH.get(name)
    if not k:
        return a
    n = 512 if name in FINE else 256
    a = cv2.resize(a, (n, n), interpolation=cv2.INTER_AREA)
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


def bank(name, a, stone, seed):
    """earth cut through, as the side of a bank shows it: layers, and stones set in it, outlined and lit from the upper left as the props are (user, 2026-12-25)"""
    n, S, rnd = 512, 2, np.random.RandomState(seed)
    a = cv2.resize(punch(name[:0] or 'dirt', level(a, .8)) if stone[0] > 90 else level(a, .8) * 1.25, (n, n), interpolation=cv2.INTER_AREA).astype(np.float32)
    y, x = np.mgrid[0:n, 0:n] / n * 2 * np.pi
    a *= (1 + .1 * np.sin(3 * y + .55 * np.sin(x) + .3 * np.sin(3 * x)) + .05 * np.sin(8 * y + .8 * np.sin(2 * x)))[..., None]
    big = cv2.resize(a, (n * S, n * S), interpolation=cv2.INTER_LINEAR)
    done = []
    for i in range(400):
        r = rnd.choice([10, 13, 17, 22, 30, 40], p=[.24, .24, .2, .16, .1, .06]) * S / 2 * 1.25
        cx, cy = rnd.rand(2) * n * S
        if any(np.hypot((cx - q[0] + n * S / 2) % (n * S) - n * S / 2, (cy - q[1] + n * S / 2) % (n * S) - n * S / 2) < (r + q[2]) * 1.5 for q in done):
            continue
        done.append((cx, cy, r))
        if len(done) > 34:
            break
        t = np.sort(rnd.rand(8) * .5 + np.arange(8)) / 8 * 2 * np.pi
        k = r * (.82 + rnd.rand(8) * .3)
        P = np.stack([np.cos(t) * k * 1.3, np.sin(t) * k * .85], 1)
        c = np.array(stone, np.float32) * (.86 + rnd.rand() * .3)
        for ox in (-n * S, 0, n * S):
            for oy in (-n * S, 0, n * S):
                Q = P + [cx + ox, cy + oy]
                if Q[:, 0].max() < -60 or Q[:, 0].min() > n * S + 60 or Q[:, 1].max() < -60 or Q[:, 1].min() > n * S + 60:
                    continue
                f = lambda m, d=(0, 0): ((Q - [cx + ox, cy + oy]) * m + [cx + ox + d[0], cy + oy + d[1]]).astype(np.int32)
                e = max(2, r * .1)
                cv2.fillPoly(big, [f(1.12, (e * .9, e * 1.3))], (c * .22).tolist(), cv2.LINE_AA)
                cv2.fillPoly(big, [f(1.1)], (c * .3).tolist(), cv2.LINE_AA)
                cv2.fillPoly(big, [f(.94)], (c * .72).tolist(), cv2.LINE_AA)
                cv2.fillPoly(big, [f(.8, (-e, -e * 1.2))], c.tolist(), cv2.LINE_AA)
                cv2.fillPoly(big, [f(.46, (-e * 2, -e * 2.6))], (c * 1.22).tolist(), cv2.LINE_AA)
    save(name, big)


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
    bank('bank', quad(D, 0), (104, 128, 148), 5)
    bank('bank_dark', quad(D, 1), (74, 82, 92), 8)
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
    # dressed stone: the two block walls one over the other at half size (the first ashlar was a small crop of a coarser picture and clashed with the props)
    two = np.vstack([np.hstack([w, np.roll(w, 512, 1)]) for w in (quad('built', 3, (0, 0, 1024, 1024)), quad('cliff', 3, (0, 0, 1024, 1024)))])
    tex('ashlar', two, flat=.6, tint=mul(1.2, 1.15, 1.05, .9))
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
